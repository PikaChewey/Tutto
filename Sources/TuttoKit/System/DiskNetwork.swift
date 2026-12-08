//
//  DiskNetwork.swift
//  Tutto
//
//  Volumes and their free space, disk throughput from the block storage drivers'
//  cumulative counters, and network throughput from the interfaces' byte counters.
//  Rates are differences between two reads; nothing is sampled in between.
//

import Darwin
import Foundation
import IOKit

// MARK: - Disk

public struct VolumeStats: Identifiable, Equatable, Sendable {
    public var id: String { url.path }
    public var name: String
    public var url: URL
    public var total: Int64
    /// Space free right now: what `df`, Disk Utility's container free space and macOS's own
    /// low-space notices count ("Low disk space: 9.5 GB free").
    public var available: Int64
    /// More space macOS can clear on demand (caches, local snapshots, downloaded iCloud files).
    /// Finder and System Settings › Storage count it as "available" too.
    public var purgeable: Int64
    public var isInternal: Bool
    public var isRoot: Bool

    /// `freeNow` is `volumeAvailableCapacity`; `freeForImportantUsage` adds what macOS can purge
    /// (`volumeAvailableCapacityForImportantUsage`). Showing the second as "free" read 0.5 GB
    /// above what macOS warned about, on the same disk at the same moment (2026-12-08).
    public init(name: String, url: URL, total: Int64, freeNow: Int64?, freeForImportantUsage: Int64?, isInternal: Bool, isRoot: Bool) {
        self.name = name
        self.url = url
        self.total = total
        available = freeNow ?? freeForImportantUsage ?? 0
        purgeable = freeNow.flatMap { now in freeForImportantUsage.map { max($0 - now, 0) } } ?? 0
        self.isInternal = isInternal
        self.isRoot = isRoot
    }

    public var used: Int64 { max(total - available, 0) }
    public var usedFraction: Double { total > 0 ? Double(used) / Double(total) : 0 }

    /// Below this much free space the disk is "almost full": about 15 GB, the free space macOS's
    /// own space manager (`deleted`) works to get back to (its goal on a 494 GB Mac was 14.8 GB,
    /// and the kernel's low-disk warnings came at 10–12 GB free, 2026-12-07/08). On a small
    /// disk, 5 % of it, so a 64 GB drive isn't "almost full" with a quarter of it free.
    public static func almostFullBelow(total: Int64) -> Int64 { min(15_000_000_000, total / 20) }

    public var isAlmostFull: Bool { total > 0 && available < Self.almostFullBelow(total: total) }

    /// Free space with at most three significant digits, decimal units as Finder writes them:
    /// ("209", "GB"), ("9.41", "GB"), ("1.82", "TB").
    public static func sizeParts(_ value: Int64) -> (String, String) {
        let units = ["B", "KB", "MB", "GB", "TB", "PB"]
        var amount = Double(max(value, 0))
        var index = 0
        while amount >= 1000 && index < units.count - 1 {
            amount /= 1000
            index += 1
        }
        let text = amount >= 100 ? String(format: "%.0f", amount) : (amount >= 10 ? String(format: "%.1f", amount) : String(format: "%.2f", amount))
        return (text, units[index])
    }

    public static func size(_ value: Int64) -> String {
        let parts = sizeParts(value)
        return "\(parts.0) \(parts.1)"
    }
}

public struct DiskCounters: Equatable, Sendable {
    public var bytesRead: UInt64
    public var bytesWritten: UInt64
}

public enum DiskReader {
    public static func volumes() -> [VolumeStats] {
        let keys: [URLResourceKey] = [.volumeNameKey, .volumeTotalCapacityKey, .volumeAvailableCapacityForImportantUsageKey,
                                      .volumeAvailableCapacityKey, .volumeIsInternalKey, .volumeIsRootFileSystemKey,
                                      .volumeIsBrowsableKey]
        let urls = FileManager.default.mountedVolumeURLs(includingResourceValuesForKeys: keys, options: [.skipHiddenVolumes]) ?? []
        return urls.compactMap { url in
            guard let values = try? url.resourceValues(forKeys: Set(keys)),
                  values.volumeIsBrowsable ?? true,
                  let total = values.volumeTotalCapacity, total > 0 else { return nil }
            return VolumeStats(name: values.volumeName ?? url.lastPathComponent, url: url, total: Int64(total),
                               freeNow: values.volumeAvailableCapacity.map(Int64.init),
                               freeForImportantUsage: values.volumeAvailableCapacityForImportantUsage,
                               isInternal: values.volumeIsInternal ?? false, isRoot: values.volumeIsRootFileSystem ?? false)
        }
        .sorted { ($0.isRoot ? 0 : 1, $0.name) < ($1.isRoot ? 0 : 1, $1.name) }
    }

    /// The startup volume, for one-line summaries.
    public static func rootVolume() -> VolumeStats? {
        volumes().first(where: \.isRoot) ?? volumes().first
    }

    /// Bytes read and written by every disk since boot.
    public static func counters() -> DiskCounters {
        var iterator: io_iterator_t = 0
        guard IOServiceGetMatchingServices(kIOMainPortDefault, IOServiceMatching("IOBlockStorageDriver"), &iterator) == KERN_SUCCESS else {
            return DiskCounters(bytesRead: 0, bytesWritten: 0)
        }
        defer { IOObjectRelease(iterator) }
        var read: UInt64 = 0, written: UInt64 = 0
        while case let service = IOIteratorNext(iterator), service != IO_OBJECT_NULL {
            defer { IOObjectRelease(service) }
            guard let stats = IORegistryEntryCreateCFProperty(service, "Statistics" as CFString, kCFAllocatorDefault, 0)?
                .takeRetainedValue() as? [String: Any] else { continue }
            read &+= (stats["Bytes (Read)"] as? NSNumber)?.uint64Value ?? 0
            written &+= (stats["Bytes (Write)"] as? NSNumber)?.uint64Value ?? 0
        }
        return DiskCounters(bytesRead: read, bytesWritten: written)
    }
}

// MARK: - Network

public struct NetworkCounters: Equatable, Sendable {
    public var received: UInt64
    public var sent: UInt64
}

public struct NetworkInterfaceInfo: Equatable, Sendable {
    public var name: String
    public var address: String?
}

public enum NetworkReader {
    /// Bytes in and out across physical interfaces (Wi-Fi, Ethernet), since boot.
    /// Read per interface from the interface MIB, the same exact 64-bit counters `netstat -ib`
    /// prints. The `getifaddrs` and `NET_RT_IFLIST2` copies are rounded and cut to 32 bits, so
    /// they wrapped every 4 GB and blanked the rate for a second mid-download.
    public static func counters() -> NetworkCounters {
        var received: UInt64 = 0, sent: UInt64 = 0
        guard let list = if_nameindex() else { return NetworkCounters(received: 0, sent: 0) }
        defer { if_freenameindex(list) }
        var entry = list
        while entry.pointee.if_index != 0, let cName = entry.pointee.if_name {
            defer { entry += 1 }
            guard String(cString: cName).hasPrefix("en") else { continue }  // skip loopback, tunnels, bridges
            var mib: [Int32] = [CTL_NET, PF_LINK, NETLINK_GENERIC, IFMIB_IFDATA, Int32(entry.pointee.if_index), IFDATA_GENERAL]
            var data = ifmibdata()
            var size = MemoryLayout<ifmibdata>.size
            guard sysctl(&mib, u_int(mib.count), &data, &size, nil, 0) == 0 else { continue }
            received &+= data.ifmd_data.ifi_ibytes
            sent &+= data.ifmd_data.ifi_obytes
        }
        return NetworkCounters(received: received, sent: sent)
    }

    /// The first active physical interface with an IPv4 address (local only; nothing is fetched).
    public static func primaryInterface() -> NetworkInterfaceInfo? {
        var head: UnsafeMutablePointer<ifaddrs>?
        guard getifaddrs(&head) == 0, let first = head else { return nil }
        defer { freeifaddrs(head) }
        var cursor: UnsafeMutablePointer<ifaddrs>? = first
        while let entry = cursor {
            defer { cursor = entry.pointee.ifa_next }
            let flags = Int32(entry.pointee.ifa_flags)
            guard let address = entry.pointee.ifa_addr, address.pointee.sa_family == UInt8(AF_INET),
                  flags & IFF_UP != 0, flags & IFF_LOOPBACK == 0 else { continue }
            let name = String(cString: entry.pointee.ifa_name)
            guard name.hasPrefix("en") else { continue }
            var host = [CChar](repeating: 0, count: Int(NI_MAXHOST))
            getnameinfo(address, socklen_t(address.pointee.sa_len), &host, socklen_t(host.count), nil, 0, NI_NUMERICHOST)
            return NetworkInterfaceInfo(name: name, address: String(cString: host))
        }
        return nil
    }
}

// MARK: - Rates

/// Turns two cumulative counters into a per-second rate.
public struct RateMeter: Sendable {
    private var last: (value: UInt64, time: TimeInterval)?

    public init() {}

    public mutating func rate(_ value: UInt64, at time: TimeInterval = ProcessInfo.processInfo.systemUptime) -> Double? {
        defer { last = (value, time) }
        guard let last, time > last.time, value >= last.value else { return nil }
        return Double(value - last.value) / (time - last.time)
    }

    public mutating func reset() { last = nil }
}
