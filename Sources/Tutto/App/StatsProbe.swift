//
//  StatsProbe.swift
//  Tutto
//
//  `--stats-probe` (debug copies only): every reading the menu bar panel shows, formatted the way
//  the panel formats it, next to what Apple's own tools say at the same moment. Exits 1 when a
//  reading that has an Apple counterpart disagrees with it beyond the tolerance printed beside it,
//  so it works as a pass/fail check (`scripts/stats-compare.sh` builds and runs it).
//
//  Apple's numbers come from: `df` and `diskutil` (disk), `vm_stat` and `memory_pressure`
//  (memory), `top -l 2` (CPU), the IOAccelerator statistics Activity Monitor's GPU History reads
//  (GPU), `pmset -g batt`, `system_profiler SPPowerDataType` and the SMC's own system-power sensor
//  `PSTR` (battery), `netstat -ib` deltas (network), `pmset -g therm` (heat). Nothing needs a
//  password. Temperature and the agents' limits have no Apple number: those rows are information.
//

#if DEBUG
import AppKit
import CBridges
import TuttoKit

@MainActor
enum StatsProbe {
    static func runIfRequested() -> Bool {
        guard CommandLine.arguments.contains("--stats-probe") else { return false }
        let wantsAgents = !CommandLine.arguments.contains("--no-agents")
        var rows: [Row] = []

        // Instant readings first, before any of Apple's tools run (starting a process is load of its
        // own): Tutto's battery read and the SMC's system-power sensor side by side.
        let battery = BatteryReader.read()
        let pstr = smc("PSTR")
        let registry = batteryRegistry()
        let volume = DiskReader.rootVolume()
        let df = dfAvailable()
        let memory = MemoryReader.read()
        let vmStat = run("/usr/bin/vm_stat", []) ?? ""

        // The one-second window, aligned to `top`'s: Tutto's CPU ticks are taken as `top` prints its
        // first and its second sample, so both measure the same second.
        let top = Process()
        top.executableURL = URL(fileURLWithPath: "/usr/bin/top")
        top.arguments = ["-l", "2", "-s", "1", "-n", "0"]
        let topPipe = Pipe()
        top.standardOutput = topPipe
        var topText = "", ticksBefore: [CPUTicks] = [], ticksAfter: [CPUTicks] = []
        if (try? top.run()) != nil {
            var samples = 0
            while samples < 2 {
                let chunk = topPipe.fileHandleForReading.availableData
                if chunk.isEmpty { break }
                topText += String(decoding: chunk, as: UTF8.self)
                let seen = topText.components(separatedBy: "CPU usage").count - 1
                if seen >= 1 && samples == 0 {
                    ticksBefore = CPUReader.ticks()
                    samples = 1
                }
                if seen >= 2 {
                    ticksAfter = CPUReader.ticks()
                    samples = 2
                }
            }
            top.waitUntilExit()
        }
        // Network over one second, Tutto's counters read right beside each `netstat`.
        let netStarted = ProcessInfo.processInfo.systemUptime
        let netstatBefore = netstatBytes()
        let netBefore = NetworkReader.counters()
        Thread.sleep(forTimeInterval: 1.0)
        let netstatAfter = netstatBytes()
        let netAfter = NetworkReader.counters()
        let netSeconds = ProcessInfo.processInfo.systemUptime - netStarted

        let gpu = GPUReader.read().first
        let temperatures = TemperatureSensors.read()
        let summary = TemperatureSummary(temperatures)
        let cpu = CPUReader.usage(from: ticksBefore, to: ticksAfter)
        let glance = Glance.make(battery: battery, cpu: cpu.total, memoryPressure: memory?.pressure, hottest: summary.hottest,
                                 heatPressure: HeatPressure.now, disk: volume)

        let diskutil = run("/usr/sbin/diskutil", ["info", "-plist", "/"]).flatMap(plist)
        let importantFree = (try? URL(fileURLWithPath: "/").resourceValues(forKeys: [.volumeAvailableCapacityForImportantUsageKey]))?
            .volumeAvailableCapacityForImportantUsage
        let pressure = run("/usr/bin/memory_pressure", ["-Q"]) ?? ""
        let pmsetBatt = run("/usr/bin/pmset", ["-g", "batt"]) ?? ""
        let profiler = run("/usr/sbin/system_profiler", ["SPPowerDataType"]) ?? ""
        let therm = run("/usr/bin/pmset", ["-g", "therm"]) ?? ""
        let accelerator = run("/usr/sbin/ioreg", ["-rc", "IOAccelerator", "-d", "1", "-w0"]) ?? ""

        // MARK: Disk

        let tile = volume.map { Format.diskParts($0.available) }
        let tileText = tile.map { "\($0.0) \($0.1)" } ?? "—"
        if let volume, let df {
            rows.append(Row("Disk free (tile)", tileText, Format.diskParts(df).0 + " " + Format.diskParts(df).1,
                            "df -k / · Available", compare: within(Double(volume.available), Double(df), absolute: 100e6, relative: 0.01)))
        }
        let glanceText = glance.detail.map { "\(glance.title) · \($0)" } ?? glance.title
        if glance.title.hasPrefix("Disk"), let df {
            let shown = glance.detail.flatMap(bytes(in:))
            rows.append(Row("Disk free (header)", glanceText, ByteCountFormatter.string(fromByteCount: df, countStyle: .file) + " free",
                            "df -k / (macOS's notices count this)",
                            compare: shown.map { within($0, Double(df), absolute: 100e6, relative: 0.01) } ?? .info))
        } else {
            rows.append(Row("Header line", glanceText, "—", "", compare: .info))
        }
        if let free = diskutil?["APFSContainerFree"] as? Int64 ?? (diskutil?["APFSContainerFree"] as? NSNumber)?.int64Value {
            rows.append(Row("  container free", "", gb(free), "diskutil info / · Container Free Space", compare: .info))
        }
        if let importantFree {
            rows.append(Row("  + purgeable", volume.map { "tooltip: + \(gb($0.purgeable)) macOS can clear" } ?? "",
                            gb(importantFree), "Finder/Storage \"Available\" (free + purgeable)", compare: .info))
        }
        if let volume {
            rows.append(Row("  warning rule", (glance.title == "Disk almost full" ? "almost full" : "not full")
                                + " (tile \(volume.isAlmostFull ? "red" : "plain"))",
                            "free \(gb(df ?? volume.available)) of \(gb(volume.total))",
                            "almost full below \(gb(VolumeStats.almostFullBelow(total: volume.total))) (deleted's goal ≈ 14.8 GB)", compare: .info))
        }

        // MARK: Memory

        if let memory {
            let page = Double(vmPage(vmStat) ?? 16384)
            func pages(_ key: String) -> Double { Double(vmField(vmStat, key) ?? 0) * page }
            let appleUsed = pages("Anonymous pages") - pages("Pages purgeable") + pages("Pages wired down") + pages("Pages occupied by compressor")
            rows.append(Row("Memory used", String(format: "%.1f GB · %@ %%", Double(memory.used) / 1_073_741_824, Format.percent(memory.usedFraction)),
                            String(format: "%.1f GB", appleUsed / 1_073_741_824),
                            "vm_stat: app + wired + compressed (Activity Monitor's Memory Used)",
                            compare: within(Double(memory.used), appleUsed, absolute: 300e6, relative: 0.03)))
            let freePercent = pressure.components(separatedBy: "\n").first { $0.contains("free percentage") }?
                .components(separatedBy: ":").last?.trimmingCharacters(in: .whitespaces) ?? "?"
            rows.append(Row("  pressure", memory.pressure.label, "free \(freePercent)", "memory_pressure -Q", compare: .info))
        }

        // MARK: CPU, GPU

        let cpuLine = topText.components(separatedBy: "\n").filter { $0.hasPrefix("CPU usage") }.last
        if let cpuLine, let idle = percent(before: "% idle", in: cpuLine), !ticksAfter.isEmpty {
            rows.append(Row("CPU", Format.percent(cpu.total) + " %", String(format: "%.0f %%", 100 - idle),
                            "top -l 2, 2nd sample (100 − idle), same second", compare: within(cpu.total * 100, 100 - idle, absolute: 6, relative: 0)))
        }
        if let gpu, number(after: "\"Device Utilization %\"=", in: accelerator) != nil {
            // The driver gives the load since anyone last asked (a read 5 ms after another says 4 %
            // where 200 ms says 16 %), and it swings with every frame: eight reads each, taking
            // turns 300 ms apart, compared on their means.
            var tutto: [Double] = [], apple: [Double] = []
            for _ in 0..<8 {
                Thread.sleep(forTimeInterval: 0.3)
                tutto.append((GPUReader.read().first?.utilization ?? 0) * 100)
                Thread.sleep(forTimeInterval: 0.3)
                if let text = run("/usr/sbin/ioreg", ["-rc", "IOAccelerator", "-d", "1", "-w0"]),
                   let value = number(after: "\"Device Utilization %\"=", in: text) { apple.append(value) }
            }
            let mean = { (values: [Double]) in values.isEmpty ? 0 : values.reduce(0, +) / Double(values.count) }
            rows.append(Row("GPU", Format.percent(gpu.utilization ?? 0) + String(format: " %% (mean of 8: %.0f %%)", mean(tutto)),
                            String(format: "mean of 8: %.0f %%", mean(apple)),
                            "ioreg IOAccelerator Device Utilization (Activity Monitor's GPU History)",
                            compare: within(mean(tutto), mean(apple), absolute: 12, relative: 0)))
        }

        // MARK: Battery

        if let battery {
            let pmPercent = percent(before: "%;", in: pmsetBatt)
            rows.append(Row("Battery charge", "\(battery.percent) %", pmPercent.map { "\(Int($0)) %" } ?? "?", "pmset -g batt",
                            compare: pmPercent.map { within(Double(battery.percent), $0, absolute: 0.5, relative: 0) } ?? .info))
            let pmState = pmsetBatt.components(separatedBy: ";").dropFirst().first?.trimmingCharacters(in: .whitespaces) ?? "?"
            rows.append(Row("  state", battery.stateText, pmState, "pmset -g batt", compare: .info))
            let health = profilerField(profiler, "Maximum Capacity").flatMap { Double($0.filter(\.isNumber)) }
            rows.append(Row("  health", "\(battery.healthPercent) %", health.map { "\(Int($0)) %" } ?? "?",
                            "System Settings › Battery (system_profiler)",
                            compare: health.map { within(Double(battery.healthPercent), $0, absolute: 0.5, relative: 0) } ?? .info))
            let cycles = profilerField(profiler, "Cycle Count").flatMap { Double($0) }
            rows.append(Row("  cycles", "\(battery.cycleCount)", cycles.map { "\(Int($0))" } ?? "?", "system_profiler",
                            compare: cycles.map { within(Double(battery.cycleCount), $0, absolute: 0.5, relative: 0) } ?? .info))
            let caption = battery.isPluggedIn ? "system" : "drain"
            let balance = registry.map { $0.powerIn - $0.intoBattery }
            let reference = pstr ?? balance
            rows.append(Row("  power", "\(Format.watts(battery.powerDraw)) W \(caption)",
                            reference.map { String(format: "%.1f W", $0) } ?? "?",
                            pstr != nil ? "SMC PSTR (the Mac's own system-power sensor)" : "adapter in − into battery",
                            compare: reference.map { within(battery.powerDraw ?? 0, $0, absolute: 4, relative: 0.2) } ?? .info))
            if let registry {
                rows.append(Row("    in / battery", String(format: "%.1f W in", battery.adapterInput ?? 0),
                                String(format: "%.1f W in · %+.1f W into battery · balance %.1f W · telemetry SystemLoad %.1f W",
                                       registry.powerIn, registry.intoBattery, registry.powerIn - registry.intoBattery,
                                       registry.systemLoad),
                                "ioreg AppleSmartBattery (V × I)", compare: .info))
            }
            let pmTime = pmsetBatt.range(of: #"\d+:\d+ remaining"#, options: .regularExpression).map { String(pmsetBatt[$0]) }
            let tuttoTime = Format.minutes(battery.isCharging ? battery.minutesToFull : battery.minutesToEmpty) ?? "—"
            rows.append(Row("  time left", tuttoTime, pmTime ?? "—", "pmset -g batt", compare: .info))
        }

        // MARK: Network

        if let netstatBefore, let netstatAfter {
            let tuttoIn = Double(netAfter.received &- netBefore.received) / netSeconds
            let tuttoOut = Double(netAfter.sent &- netBefore.sent) / netSeconds
            let appleIn = Double(netstatAfter.received &- netstatBefore.received) / netSeconds
            let appleOut = Double(netstatAfter.sent &- netstatBefore.sent) / netSeconds
            rows.append(Row("Network ↓", Format.rate(tuttoIn), Format.rate(appleIn), "netstat -ib en* delta, same second",
                            compare: within(tuttoIn, appleIn, absolute: 20_000, relative: 0.2)))
            rows.append(Row("Network ↑", Format.rate(tuttoOut), Format.rate(appleOut), "netstat -ib en* delta, same second",
                            compare: within(tuttoOut, appleOut, absolute: 20_000, relative: 0.2)))
        }

        // MARK: Temperature

        let thermLine = therm.components(separatedBy: "\n").first { $0.contains("CPU_Speed_Limit") || $0.contains("thermal") }?
            .trimmingCharacters(in: .whitespaces) ?? "no thermal warning recorded"
        let panelTemperature = summary.cpuAverage ?? summary.socAverage
        rows.append(Row("Temperature", panelTemperature.map { "\(Int($0.rounded())) °C" } ?? "—",
                        "no Apple number · thermal state \(thermalWord(ProcessInfo.processInfo.thermalState))",
                        "pmset -g therm: \(thermLine)", compare: .info))
        rows.append(Row("  sensors", summary.cpuAverage != nil ? "CPU average (SMC Tp keys)" : "SoC die average",
                        [summary.cpuHottest.map { "CPU hottest \(Int($0.rounded())) °C" }, summary.socAverage.map { "SoC die \(Int($0.rounded())) °C" },
                         summary.gpuAverage.map { "GPU \(Int($0.rounded())) °C" }].compactMap { $0 }.joined(separator: " · "),
                        "", compare: .info))

        // MARK: Agents

        if wantsAgents { rows += agentRows() }

        print(report(rows))
        TemperatureSensors.release()
        exit(rows.contains { $0.compare == .differs } ? 1 : 0)
    }

    // MARK: Rows

    enum Comparison: Equatable { case matches, differs, info }

    struct Row {
        var name: String
        var tutto: String
        var apple: String
        var source: String
        var compare: Comparison

        init(_ name: String, _ tutto: String, _ apple: String, _ source: String, compare: Comparison) {
            self.name = name
            self.tutto = tutto
            self.apple = apple
            self.source = source
            self.compare = compare
        }
    }

    static func within(_ a: Double, _ b: Double, absolute: Double, relative: Double) -> Comparison {
        abs(a - b) <= max(absolute, relative * max(abs(a), abs(b))) ? .matches : .differs
    }

    static func report(_ rows: [Row]) -> String {
        let stamp = DateFormatter.localizedString(from: Date(), dateStyle: .medium, timeStyle: .medium)
        var lines = ["Tutto stats probe · \(stamp)", ""]
        let widths = [20, 34, 30]
        func pad(_ text: String, _ width: Int) -> String {
            text.count >= width ? text + " " : text + String(repeating: " ", count: width - text.count)
        }
        lines.append(pad("READING", widths[0]) + pad("TUTTO SHOWS", widths[1]) + pad("APPLE SAYS", widths[2]) + "    SOURCE")
        for row in rows {
            let mark = switch row.compare {
            case .matches: "ok  "
            case .differs: "DIFF"
            case .info: "    "
            }
            lines.append(pad(row.name, widths[0]) + pad(row.tutto, widths[1]) + pad(row.apple, widths[2]) + mark + " " + row.source)
        }
        let differing = rows.filter { $0.compare == .differs }.map(\.name)
        lines.append("")
        lines.append(differing.isEmpty ? "All compared readings agree." : "Disagree: " + differing.map { $0.trimmingCharacters(in: .whitespaces) }.joined(separator: ", "))
        return lines.joined(separator: "\n")
    }

    // MARK: Agents

    private static func agentRows() -> [Row] {
        let agents = AgentsModule()
        agents.start()
        agents.begin()
        let began = Date()
        while Date().timeIntervalSince(began) < 12, agents.claudeLimits == nil || agents.claudeLimits?.week?.exact == false {
            RunLoop.main.run(until: Date().addingTimeInterval(0.25))
        }
        let now = Date()
        var rows: [Row] = []
        let home = FileManager.default.homeDirectoryForCurrentUser
        let claudeCode = (try? Data(contentsOf: home.appendingPathComponent(".claude.json"))).flatMap(ClaudeUsageSnapshot.parse)
        let codexLog = latestCodexReading(home: home)
        for limits in agents.limits {
            for estimate in [limits.week, limits.fiveHour].compactMap({ $0 }) {
                let window = AgentText.window(estimate.window)
                var reference = "—", source = ""
                switch limits.tool {
                case .claude:
                    let value = estimate.window == .week ? claudeCode?.week : claudeCode?.fiveHour
                    reference = value.map { "\(Int($0.rounded())) %" } ?? "—"
                    source = (estimate.exact ? "Claude's usage API (what Settings › Usage shows) · " : "estimate from transcripts · ")
                        + (claudeCode.map { "Claude Code's last /usage, \(age(now.timeIntervalSince($0.fetched)))" }
                            ?? "no local copy to compare: check Settings › Usage by eye")
                default:
                    let value = estimate.window == .week ? codexLog?.week : codexLog?.fiveHour
                    let resets = estimate.window == .week ? codexLog?.weekResets : codexLog?.fiveHourResets
                    let reset = resets.map { $0 <= now } ?? false
                    reference = reset ? "0 % (window reset)" : value.map { "\(Int($0.rounded())) %" } ?? "—"
                    source = codexLog.map { "Codex's own log, newest rate_limits, \(age(now.timeIntervalSince($0.at)))" } ?? "no Codex log"
                }
                rows.append(Row("\(limits.tool.name) \(window)", AgentText.percent(estimate), reference, source, compare: .info))
            }
        }
        agents.end()
        agents.stop()
        return rows
    }

    /// The newest `rate_limits` line Codex wrote, read straight from its session logs.
    private static func latestCodexReading(home: URL) -> (at: Date, fiveHour: Double?, fiveHourResets: Date?, week: Double?, weekResets: Date?)? {
        let root = home.appendingPathComponent(".codex/sessions")
        guard let walker = FileManager.default.enumerator(at: root, includingPropertiesForKeys: [.contentModificationDateKey]) else { return nil }
        var newest: (URL, Date)?
        for case let url as URL in walker where url.pathExtension == "jsonl" {
            let date = (try? url.resourceValues(forKeys: [.contentModificationDateKey]))?.contentModificationDate ?? .distantPast
            if newest == nil || date > newest!.1 { newest = (url, date) }
        }
        guard let file = newest?.0, let text = try? String(contentsOf: file, encoding: .utf8) else { return nil }
        for line in text.split(separator: "\n").reversed() where line.contains("\"rate_limits\"") {
            guard let object = try? JSONSerialization.jsonObject(with: Data(line.utf8)) as? [String: Any],
                  let payload = object["payload"] as? [String: Any], let limits = payload["rate_limits"] as? [String: Any] else { continue }
            let at = (object["timestamp"] as? String).flatMap { ISO8601DateFormatter.fractional.date(from: $0) } ?? newest!.1
            func window(_ key: String) -> (Double?, Date?, Double?) {
                guard let w = limits[key] as? [String: Any] else { return (nil, nil, nil) }
                return ((w["used_percent"] as? NSNumber)?.doubleValue,
                        (w["resets_at"] as? NSNumber).map { Date(timeIntervalSince1970: $0.doubleValue) },
                        (w["window_minutes"] as? NSNumber)?.doubleValue)
            }
            let primary = window("primary"), secondary = window("secondary")
            let primaryIsWeek = (primary.2 ?? 300) > 1440
            return primaryIsWeek ? (at, secondary.0, secondary.1, primary.0, primary.1) : (at, primary.0, primary.1, secondary.0, secondary.1)
        }
        return nil
    }

    // MARK: Apple's tools

    nonisolated static func run(_ path: String, _ arguments: [String]) -> String? {
        let process = Process()
        process.executableURL = URL(fileURLWithPath: path)
        process.arguments = arguments
        let pipe = Pipe()
        process.standardOutput = pipe
        process.standardError = FileHandle.nullDevice
        do { try process.run() } catch { return nil }
        let data = pipe.fileHandleForReading.readDataToEndOfFile()
        process.waitUntilExit()
        return String(decoding: data, as: UTF8.self)
    }

    private static func dfAvailable() -> Int64? {
        guard let text = run("/bin/df", ["-k", "/"]), let line = text.split(separator: "\n").dropFirst().first else { return nil }
        let fields = line.split(separator: " ", omittingEmptySubsequences: true)
        guard fields.count > 3, let kilobytes = Int64(fields[3]) else { return nil }
        return kilobytes * 1024
    }

    private static func netstatBytes() -> (received: UInt64, sent: UInt64)? {
        guard let text = run("/usr/sbin/netstat", ["-ibn"]) else { return nil }
        var received: UInt64 = 0, sent: UInt64 = 0
        var seen = Set<String>()
        let lines = text.split(separator: "\n")
        guard let header = lines.first?.split(separator: " ", omittingEmptySubsequences: true),
              let ibytes = header.firstIndex(of: "Ibytes"), let obytes = header.firstIndex(of: "Obytes") else { return nil }
        for line in lines.dropFirst() {
            let fields = line.split(separator: " ", omittingEmptySubsequences: true)
            // The <Link#n> row carries the interface's totals; one per interface.
            guard fields.count == header.count, fields[0].hasPrefix("en"), fields[2].hasPrefix("<Link"),
                  seen.insert(String(fields[0])).inserted,
                  let r = UInt64(fields[ibytes]), let s = UInt64(fields[obytes]) else { continue }
            received &+= r
            sent &+= s
        }
        return (received, sent)
    }

    private static func batteryRegistry() -> (powerIn: Double, intoBattery: Double, systemLoad: Double)? {
        guard let text = run("/usr/sbin/ioreg", ["-rn", "AppleSmartBattery", "-w0"]) else { return nil }
        /// ioreg prints signed values as unsigned 64-bit: read them back through the bit pattern.
        func signed(_ key: String) -> Double? {
            guard let range = text.range(of: key) else { return nil }
            return UInt64(text[range.upperBound...].prefix(while: \.isNumber)).map { Double(Int64(bitPattern: $0)) }
        }
        guard let voltage = signed("\"Voltage\" = "), let amps = signed("\"InstantAmperage\" = ") else { return nil }
        return ((signed("\"SystemPowerIn\"=") ?? 0) / 1000, voltage * amps / 1e6, (signed("\"SystemLoad\"=") ?? 0) / 1000)
    }

    private static func smc(_ key: String) -> Double? {
        var value = TSMCValue()
        var out = 0.0
        guard key.withCString({ TSMCRead($0, &value) }), TSMCValueAsDouble(&value, &out) else { return nil }
        return out
    }

    // MARK: Parsing

    private static func plist(_ text: String) -> [String: Any]? {
        try? PropertyListSerialization.propertyList(from: Data(text.utf8), format: nil) as? [String: Any]
    }

    static func number(after key: String, in text: String) -> Double? {
        guard let range = text.range(of: key) else { return nil }
        let digits = text[range.upperBound...].prefix { $0.isNumber || $0 == "." || $0 == "-" }
        return Double(digits)
    }

    /// The number just before `suffix`, as in "12.5% idle" or "55%;".
    static func percent(before suffix: String, in text: String) -> Double? {
        guard let range = text.range(of: suffix) else { return nil }
        let digits = text[..<range.lowerBound].reversed().prefix { $0.isNumber || $0 == "." }
        return Double(String(digits.reversed()))
    }

    private static func vmPage(_ text: String) -> Int? {
        number(after: "page size of ", in: text).map(Int.init)
    }

    /// "Pages wired down:                        123456." → 123456.
    private static func vmField(_ text: String, _ key: String) -> Int? {
        guard let line = text.split(separator: "\n").first(where: { $0.hasPrefix(key + ":") }) else { return nil }
        return Int(line.split(separator: " ").last?.trimmingCharacters(in: CharacterSet(charactersIn: ".")) ?? "")
    }

    private static func profilerField(_ text: String, _ key: String) -> String? {
        text.split(separator: "\n").first { $0.trimmingCharacters(in: .whitespaces).hasPrefix(key + ":") }?
            .split(separator: ":", maxSplits: 1).last?.trimmingCharacters(in: .whitespaces)
    }

    /// "10.1 GB free" → 10.1e9 (decimal, as Tutto and Finder write it).
    static func bytes(in text: String) -> Double? {
        let scanner = Scanner(string: text)
        _ = scanner.scanUpToCharacters(from: .decimalDigits)
        guard let value = scanner.scanDouble() else { return nil }
        let rest = text[text.index(text.startIndex, offsetBy: scanner.currentIndex.utf16Offset(in: text))...].trimmingCharacters(in: .whitespaces)
        let scale: Double = rest.hasPrefix("TB") ? 1e12 : rest.hasPrefix("GB") ? 1e9 : rest.hasPrefix("MB") ? 1e6 : rest.hasPrefix("KB") ? 1e3 : 1
        return value * scale
    }

    private static func gb(_ bytes: Int64) -> String { String(format: "%.2f GB", Double(bytes) / 1e9) }

    private static func age(_ seconds: TimeInterval) -> String {
        seconds < 90 ? "\(Int(seconds)) s ago" : seconds < 5400 ? "\(Int(seconds / 60)) min ago" : String(format: "%.1f h ago", seconds / 3600)
    }

    private static func thermalWord(_ state: ProcessInfo.ThermalState) -> String {
        switch state {
        case .nominal: "nominal"
        case .fair: "fair"
        case .serious: "serious"
        case .critical: "critical"
        @unknown default: "unknown"
        }
    }
}

private extension ISO8601DateFormatter {
    static let fractional: ISO8601DateFormatter = {
        let formatter = ISO8601DateFormatter()
        formatter.formatOptions = [.withInternetDateTime, .withFractionalSeconds]
        return formatter
    }()
}
#endif
