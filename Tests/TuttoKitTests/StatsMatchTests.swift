import XCTest
@testable import TuttoKit

/// The panel's numbers against the ones macOS gives for the same thing. On 2026-12-08 the panel
/// said "Disk almost full · 10.1 GB free" while macOS said "Low disk space: 9.5 GB free", and
/// "84 W system" while the Mac charged from a 70 W adapter.
final class StatsMatchTests: XCTestCase {
    private let gigabyte: Int64 = 1_000_000_000

    private func volume(total: Int64, free: Int64, important: Int64? = nil) -> VolumeStats {
        VolumeStats(name: "Macintosh HD", url: URL(fileURLWithPath: "/"), total: total, freeNow: free,
                    freeForImportantUsage: important, isInternal: true, isRoot: true)
    }

    // MARK: Disk

    /// Measured on a 494 GB Mac: free plus what macOS can purge 9.97 GB, free right now 9.41 GB (`df`).
    func testFreeSpaceIsWhatIsFreeNowWithPurgeableApart() {
        let disk = volume(total: 494_332_366_848, free: 9_410_000_000, important: 9_970_000_000)
        XCTAssertEqual(disk.available, 9_410_000_000)
        XCTAssertEqual(disk.purgeable, 560_000_000)
        XCTAssertEqual(disk.used, 494_332_366_848 - 9_410_000_000)
    }

    func testPurgeableIsNeverNegative() {
        XCTAssertEqual(volume(total: 500 * gigabyte, free: 20 * gigabyte, important: 19 * gigabyte).purgeable, 0)
        XCTAssertEqual(volume(total: 500 * gigabyte, free: 20 * gigabyte, important: nil).purgeable, 0)
    }

    /// The live reader against `df`, which counts what is free right now, as macOS's own
    /// low-space notices do. Writes between the two reads are allowed for.
    func testLiveFreeSpaceMatchesDf() throws {
        let root = try XCTUnwrap(DiskReader.rootVolume())
        let df = Process()
        df.executableURL = URL(fileURLWithPath: "/bin/df")
        df.arguments = ["-k", "/"]
        let pipe = Pipe()
        df.standardOutput = pipe
        try df.run()
        let text = String(decoding: pipe.fileHandleForReading.readDataToEndOfFile(), as: UTF8.self)
        df.waitUntilExit()
        let fields = try XCTUnwrap(text.split(separator: "\n").dropFirst().first).split(separator: " ")
        let available = try XCTUnwrap(Int64(fields[3])) * 1024
        XCTAssertLessThan(abs(root.available - available), 200_000_000,
                          "Tutto \(root.available) vs df \(available): purgeable space counted as free?")
    }

    /// macOS's space manager (`deleted`) works to keep about 15 GB free and leaves the disk alone
    /// above that; the old rule (95 % used) warned from 24.7 GB on a 494 GB disk and 100 GB on 2 TB.
    func testAlmostFullWhereMacOSStartsClearingSpace() {
        XCTAssertTrue(volume(total: 494 * gigabyte, free: 9 * gigabyte).isAlmostFull)
        XCTAssertTrue(volume(total: 494 * gigabyte, free: 14 * gigabyte).isAlmostFull)
        XCTAssertFalse(volume(total: 494 * gigabyte, free: 20 * gigabyte).isAlmostFull)
        XCTAssertTrue(volume(total: 2000 * gigabyte, free: 14 * gigabyte).isAlmostFull)
        XCTAssertFalse(volume(total: 2000 * gigabyte, free: 90 * gigabyte).isAlmostFull)
        // A small disk: 5 % of it, so it isn't "almost full" while a quarter of it is free.
        XCTAssertTrue(volume(total: 256 * gigabyte, free: 12 * gigabyte).isAlmostFull)
        XCTAssertFalse(volume(total: 64 * gigabyte, free: 4 * gigabyte).isAlmostFull)
    }

    /// The header line names the same free space as the tile and as macOS.
    func testDiskWarningNamesWhatIsFreeNow() {
        let disk = volume(total: 494_332_366_848, free: 9_410_000_000, important: 9_970_000_000)
        let glance = Glance.make(battery: nil, cpu: 0.2, memoryPressure: .normal, hottest: 45, heatPressure: false, disk: disk)
        XCTAssertEqual(glance, Glance("Disk almost full", "9.41 GB free", level: .notice))
        let roomy = volume(total: 494_332_366_848, free: 20 * gigabyte)
        XCTAssertEqual(Glance.make(battery: nil, cpu: 0.2, memoryPressure: .normal, hottest: 45, heatPressure: false, disk: roomy),
                       Glance("All good"))
    }

    // MARK: Battery power

    /// This Mac on its 70 W adapter, charging at 56 %: the power telemetry's SystemLoad read 84 W,
    /// more than the adapter delivers (67.6 W), while the pack took 54 W and the SMC's own
    /// system-power sensor (PSTR) read 22 W.
    private let charging: [String: Any] = [
        "CurrentCapacity": 56, "MaxCapacity": 100, "DesignCapacity": 6249, "NominalChargeCapacity": 5741,
        "Voltage": 12193, "InstantAmperage": 4459, "ExternalConnected": true, "IsCharging": true, "FullyCharged": false,
        "AdapterDetails": ["Watts": 68, "Name": "70W USB-C Power Adapter "],
        "PowerTelemetryData": ["SystemLoad": 84000, "SystemPowerIn": 67600, "BatteryPower": NSNumber(value: UInt64(bitPattern: -16400))],
    ]

    func testPowerWhileChargingIsWhatTheMacUsesNotSystemLoad() {
        var info = BatteryReader.parse(charging)
        XCTAssertEqual(info.batteryPower ?? 0, 12.193 * 4.459, accuracy: 0.01, "into the pack: its voltage × current")
        XCTAssertEqual(info.powerDraw ?? 0, 67.6 - 12.193 * 4.459, accuracy: 0.01, "adapter in − into the battery")
        XCTAssertLessThan(info.powerDraw ?? .infinity, info.adapterInput ?? 0)
        info.measuredSystemPower = 21.7
        XCTAssertEqual(info.powerDraw ?? 0, 21.7, accuracy: 0.001, "the SMC's system-power sensor when it can be read")
    }

    /// On power and not charging, SystemLoad equals the adapter's input (10.46 W, matching SMC PSTR 10.41 W).
    func testPowerOnAdapterNotChargingIsTheAdapterInput() {
        let info = BatteryReader.parse([
            "CurrentCapacity": 80, "Voltage": 12900, "InstantAmperage": 0, "ExternalConnected": true, "IsCharging": false,
            "PowerTelemetryData": ["SystemLoad": 10458, "SystemPowerIn": 10458, "BatteryPower": 0],
        ])
        XCTAssertEqual(info.powerDraw ?? 0, 10.458, accuracy: 0.001)
        XCTAssertEqual(info.batteryPower ?? 1, 0, accuracy: 0.001)
    }

    /// Just unplugged, the gauge reported 0 A and a SystemLoad of 0 for over a minute while the
    /// system-power sensor read 4.7 W: Tutto showed "0.0 W drain". The sensor is the drain; with
    /// no reading at all the panel shows nothing rather than 0 W.
    func testPowerJustUnpluggedIsTheSensorNotAZeroGauge() {
        let unplugged: [String: Any] = [
            "CurrentCapacity": 95, "MaxCapacity": 100, "Voltage": 12808, "InstantAmperage": 0, "Amperage": 0,
            "ExternalConnected": false, "IsCharging": false, "FullyCharged": false,
            "PowerTelemetryData": ["SystemLoad": 0, "SystemPowerIn": 0, "BatteryPower": 0],
        ]
        var info = BatteryReader.parse(unplugged)
        XCTAssertNil(info.powerDraw, "a gauge that reads 0 A isn't a 0 W drain")
        info.measuredSystemPower = 4.7
        XCTAssertEqual(info.powerDraw ?? 0, 4.7, accuracy: 0.001)
    }

    /// On battery with the gauge updating, the sensor and the pack agree closely enough that the
    /// sensor stays the one number.
    func testPowerOnBatteryPrefersTheSensor() {
        let discharging: [String: Any] = [
            "CurrentCapacity": 90, "MaxCapacity": 100, "Voltage": 12500, "InstantAmperage": NSNumber(value: UInt64(bitPattern: -800)),
            "ExternalConnected": false, "IsCharging": false, "FullyCharged": false,
            "PowerTelemetryData": ["SystemLoad": 10100, "SystemPowerIn": 0, "BatteryPower": 10100],
        ]
        var info = BatteryReader.parse(discharging)
        XCTAssertEqual(info.powerDraw ?? 0, 10.1, accuracy: 0.001, "the telemetry when there's no sensor reading")
        info.measuredSystemPower = 9.8
        XCTAssertEqual(info.powerDraw ?? 0, 9.8, accuracy: 0.001)
    }

    /// Live: whatever the Mac is doing on power, it can't use more than its adapter delivers while
    /// the battery charges.
    func testLivePowerWhileChargingIsBelowAdapterInput() throws {
        guard let info = BatteryReader.read(), info.isPluggedIn, info.isCharging, let input = info.adapterInput else {
            throw XCTSkip("Not charging from an adapter right now")
        }
        let draw = try XCTUnwrap(info.powerDraw)
        XCTAssertLessThanOrEqual(draw, input + 1, "\(draw) W used while \(input) W comes in and the battery charges")
    }
}
