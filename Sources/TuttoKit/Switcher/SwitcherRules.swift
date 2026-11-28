//
//  SwitcherRules.swift
//  Tutto (window switcher)
//
//  The decisions behind the switcher, kept free of system calls so they can be tested:
//  which windows count, what a card is called, in what order cards appear, how search
//  ranks, and how a name you gave a window finds it again after the app restarts.
//

import CoreGraphics
import Foundation

// MARK: - Which windows count

public enum WindowAdmission {
    public struct Options: Sendable, Equatable {
        public var includeMinimized = true
        public var includeHidden = true
        public init(includeMinimized: Bool = true, includeHidden: Bool = true) {
            self.includeMinimized = includeMinimized
            self.includeHidden = includeHidden
        }
    }

    /// A window someone would switch to: a top-level document window that is shown on its
    /// Space, minimized, or belongs to a hidden app. Not helper surfaces, sheets, invisible
    /// windows, or toolbar strips. Without the window server's flags (a future macOS), falls
    /// back to "titled and reasonably large".
    public static func admits(_ window: ServerWindow, options: Options = Options(), haveFlags: Bool = true) -> Bool {
        guard window.layer == 0, window.parent == 0, window.alpha > 0,
              window.frame.width >= 100, window.frame.height >= 50 else { return false }
        guard haveFlags else { return !window.title.isEmpty }
        guard WindowFlags.isDocument(window.tags) else { return false }
        if WindowFlags.isMinimized(window.tags) { return options.includeMinimized }
        if WindowFlags.isAppHidden(window.tags) { return options.includeHidden }
        return WindowFlags.isShown(window.attributes)
    }
}

// MARK: - Titles

public enum WindowTitles {
    private static let separators = [" — ", " – ", " - ", " | ", " · "]

    /// What to show for a window title: the app's own name trimmed off the end
    /// ("Quest — Mozilla Firefox" → "Quest", "general - Discord" → "general") and a file path
    /// shortened to its last part.
    public static func clean(_ title: String, appName: String) -> String {
        var text = title.trimmingCharacters(in: .whitespacesAndNewlines)
        guard !text.isEmpty else { return "" }
        let app = appName.lowercased()
        // The last separator in the title, whichever kind it is.
        let last = separators.compactMap { text.range(of: $0, options: .backwards) }.max { $0.lowerBound < $1.lowerBound }
        if let range = last, !app.isEmpty {
            let suffix = text[range.upperBound...].lowercased()
            let head = text[..<range.lowerBound]
            if !head.isEmpty, suffix.contains(app) || app.contains(suffix) {
                text = String(head).trimmingCharacters(in: .whitespaces)
            }
        }
        if text.hasPrefix("/") || text.hasPrefix("~/"), !text.contains(" "), let last = text.split(separator: "/").last {
            text = String(last)
        }
        return text
    }
}

// MARK: - Order

public enum SwitcherOrder {
    /// Front-to-back order for the cards: windows you used most recently first (`recent`,
    /// newest first), then the rest in the window server's stacking order, and windows that
    /// are minimized or belong to hidden apps after everything else.
    public static func order(_ windows: [(id: CGWindowID, zIndex: Int, demoted: Bool)], recent: [CGWindowID]) -> [CGWindowID] {
        var rank: [CGWindowID: Int] = [:]
        for (index, id) in recent.enumerated() where rank[id] == nil { rank[id] = index }
        return windows.sorted { a, b in
            if a.demoted != b.demoted { return !a.demoted }
            switch (rank[a.id], rank[b.id]) {
            case let (x?, y?): return x < y
            case (_?, nil): return true
            case (nil, _?): return false
            default: return a.zIndex < b.zIndex
            }
        }
        .map(\.id)
    }

    /// A card: a window, or an app with no window here.
    public enum Card: Hashable, Sendable {
        case window(CGWindowID)
        case app(pid_t)
    }

    /// `order`, with the apps whose windows are all on other desktops ("This Space"; `away`: their
    /// windows) mixed in, each where the one of its windows you used last would be: the app you
    /// just came from is one press away, not after every window here. An app none of whose
    /// windows you've used since Tutto started isn't placed; it goes after the windows, with the
    /// apps that have none.
    public static func order(_ windows: [(id: CGWindowID, zIndex: Int, demoted: Bool)], away: [pid_t: [CGWindowID]],
                             recent: [CGWindowID]) -> [Card] {
        var lead: [CGWindowID: pid_t] = [:]
        for (pid, ids) in away {
            let theirs = Set(ids)
            if let id = recent.first(where: theirs.contains) { lead[id] = pid }
        }
        let placed = lead.keys.map { (id: $0, zIndex: Int.max, demoted: false) }
        return order(windows + placed, recent: recent).map { id in lead[id].map(Card.app) ?? .window(id) }
    }

    /// Which card is selected when the switcher opens. Forward skips the window you're in, so
    /// one press goes back to the previous window; backward starts from the end.
    public static func initialSelection(count: Int, firstIsCurrent: Bool, backward: Bool) -> Int {
        guard count > 0 else { return 0 }
        if backward { return count - 1 }
        return firstIsCurrent && count > 1 ? 1 : 0
    }

    /// Moves `selection` by `step`, wrapping around.
    public static func move(_ selection: Int, by step: Int, count: Int) -> Int {
        guard count > 0 else { return 0 }
        return ((selection + step) % count + count) % count
    }

    /// The card for the window you're in: the front app's frontmost card on screen (`onScreen`:
    /// the windows on screen, front to back; the window server's full order mixes in other
    /// Spaces'). Some apps (Roblox Studio, games) keep untitled helper surfaces above their own
    /// window, and those are never cards. An app in front with no card on screen (Finder at the
    /// desktop) has none, so the first press goes to the window you used last.
    public static func current(onScreen: [CGWindowID], frontApp: pid_t?, cards: [(id: CGWindowID, pid: pid_t)]) -> CGWindowID? {
        let owner = Dictionary(cards.map { ($0.id, $0.pid) }, uniquingKeysWith: { a, _ in a })
        return onScreen.first { id in owner[id].map { frontApp == nil || $0 == frontApp } ?? false }
    }

    /// Apps without a card of their own, the most recently in front first (`lastUsed`: when each
    /// was); apps not in front since Tutto started keep their order, after those.
    public static func apps(_ pids: [pid_t], lastUsed: [pid_t: TimeInterval]) -> [pid_t] {
        pids.enumerated().sorted { a, b in
            switch (lastUsed[a.element], lastUsed[b.element]) {
            case let (x?, y?): return x > y
            case (_?, nil): return true
            case (nil, _?): return false
            default: return a.offset < b.offset
            }
        }
        .map(\.element)
    }
}

/// Which windows "This Space" shows.
public enum SpaceScope {
    /// From an app in full screen, every Space's windows: the app has its Space to itself, and
    /// you're there to leave it. `frontSpace` is the Space of the window you're in; when that
    /// isn't known, every Space on show being a full-screen one decides.
    public static func showsEverySpace(current: [SpaceInfo], frontSpace: UInt64?) -> Bool {
        if let frontSpace, let space = current.first(where: { $0.id == frontSpace }) { return space.isFullScreen }
        return !current.isEmpty && current.allSatisfy(\.isFullScreen)
    }

    /// "This Space" from a desktop (`here`: the Spaces showing). `kept`: the windows that stay: on
    /// a Space showing or one not known; in full screen (`fullScreen`: those Spaces), since an app
    /// in full screen has its Space to itself and shows with its picture wherever you are; and
    /// the ones `tucked` away (minimized, or their app hidden). `away`: the apps with no window to
    /// see here, with their windows on other desktops; one minimized here doesn't count.
    public static func split(_ windows: [(id: CGWindowID, pid: pid_t, space: UInt64?, tucked: Bool)],
                             here: Set<UInt64>, fullScreen: Set<UInt64>) -> (kept: [CGWindowID], away: [pid_t: [CGWindowID]]) {
        var kept: [CGWindowID] = []
        var away: [pid_t: [CGWindowID]] = [:]
        var seen = Set<pid_t>()
        for window in windows {
            if let space = window.space, !here.contains(space), !fullScreen.contains(space), !window.tucked {
                away[window.pid, default: []].append(window.id)
            } else {
                kept.append(window.id)
                if !window.tucked { seen.insert(window.pid) }
            }
        }
        return (kept, away.filter { !seen.contains($0.key) })
    }
}

/// Windows used most recently, newest first. Bounded; ids of closed windows age out.
/// The pointer picks a card only after it has really moved. A pointer that was resting where
/// the switcher happens to open, or a card sliding under a pointer that's standing still,
/// leaves the selection alone; moving it is what says "this one".
public struct PointerIntent: Sendable, Equatable {
    /// Points it has to travel from where it was when the switcher opened before it picks
    /// anything: a hand resting on the mouse nudges it a few points without meaning to point (in
    /// a game the pointer sits mid-screen, right where the switcher opens).
    public static let wake: CGFloat = 10
    /// After that, points between picks; a nudge of the desk or a resting finger doesn't count.
    public static let threshold: CGFloat = 2
    private var last: CGPoint
    private var awake = false

    /// `point`: where the pointer is as the switcher opens.
    public init(at point: CGPoint) {
        last = point
    }

    /// True when the pointer is now somewhere else than it last was (and remembers where).
    public mutating func moved(to point: CGPoint) -> Bool {
        let limit = awake ? Self.threshold : Self.wake
        guard abs(point.x - last.x) > limit || abs(point.y - last.y) > limit else { return false }
        last = point
        awake = true
        return true
    }
}

/// The windows you were in, newest first, each with its app (bundle ID): what puts the window
/// you were just in one press away.
public struct RecentWindows: Sendable, Equatable {
    public struct Entry: Codable, Sendable, Equatable {
        public let id: CGWindowID
        public var app: String
        public init(id: CGWindowID, app: String) {
            self.id = id
            self.app = app
        }
    }

    public private(set) var entries: [Entry] = []
    public let limit: Int
    public var ids: [CGWindowID] { entries.map(\.id) }

    public init(limit: Int = 64) { self.limit = limit }

    /// `app`: the window's bundle ID ("" when not known, which keeps the one known already).
    public mutating func touch(_ id: CGWindowID, app: String = "") {
        let known = entries.first { $0.id == id }?.app ?? ""
        entries.removeAll { $0.id == id }
        entries.insert(Entry(id: id, app: app.isEmpty ? known : app), at: 0)
        if entries.count > limit { entries.removeLast(entries.count - limit) }
    }

    /// Forgets the windows of apps that quit (`running`: bundle IDs). A window missing from one
    /// listing keeps its place: it's on its way between Spaces, mid-animation or briefly not shown,
    /// and forgetting it there sent it to the end of the cards. Window numbers aren't reused
    /// while you're logged in, so a closed window's entry is harmless until `limit` drops it.
    public mutating func keep(appsRunning running: Set<String>) {
        entries.removeAll { !$0.app.isEmpty && !running.contains($0.app) }
    }

    /// Puts back the order saved before Tutto restarted, after the windows used since (they're
    /// newer). Only in the same login (`session`; window numbers start over after logging out) and
    /// only for windows that still belong to the same app (`windows`: each window there now, with
    /// its app's bundle ID).
    public mutating func restore(_ saved: SwitcherMemory, session: String, windows: [CGWindowID: String]) {
        guard saved.session == session, !session.isEmpty else { return }
        let have = Set(ids)
        let back = saved.windows.filter { entry in
            !have.contains(entry.id) && !entry.app.isEmpty && windows[entry.id] == entry.app
        }
        entries.append(contentsOf: back)
        if entries.count > limit { entries.removeLast(entries.count - limit) }
    }
}

/// What the window switcher remembers across a restart of Tutto: the windows you were in and
/// when each app was last in front (system uptime, which a restart of Tutto doesn't reset).
public struct SwitcherMemory: Codable, Sendable, Equatable {
    public var session: String
    public var windows: [RecentWindows.Entry]
    public var appTimes: [String: TimeInterval]

    public init(session: String, recent: RecentWindows, apps: [String: TimeInterval]) {
        self.session = session
        windows = recent.entries.filter { !$0.app.isEmpty }
        appTimes = apps
    }

    /// The saved app times for the apps running now (`running`: bundle ID → pid), by pid; none
    /// from another login.
    public func apps(session: String, running: [String: pid_t]) -> [pid_t: TimeInterval] {
        guard self.session == session, !session.isEmpty else { return [:] }
        var times: [pid_t: TimeInterval] = [:]
        for (app, time) in appTimes {
            if let pid = running[app] { times[pid] = time }
        }
        return times
    }
}

// MARK: - Search

public enum WindowSearch {
    public struct Item: Sendable, Equatable {
        public let name: String?
        public let title: String
        public let app: String
        public init(name: String?, title: String, app: String) {
            self.name = name
            self.title = title
            self.app = app
        }
    }

    /// Indices of matching items, best first. A name you gave a window outranks its title,
    /// which outranks the app name; a match at the start of a field or of a word ranks higher.
    /// Ties keep the given (recent-first) order.
    public static func rank(_ query: String, in items: [Item]) -> [Int] {
        let needle = query.trimmingCharacters(in: .whitespaces).lowercased()
        guard !needle.isEmpty else { return Array(items.indices) }
        return items.enumerated().compactMap { index, item -> (Int, Int)? in
            let fields: [(String?, Int)] = [(item.name, 300), (item.title, 200), (item.app, 100)]
            let best = fields.compactMap { text, weight in score(needle, in: text).map { weight + $0 } }.max()
            return best.map { (index, $0) }
        }
        .sorted { $0.1 != $1.1 ? $0.1 > $1.1 : $0.0 < $1.0 }
        .map(\.0)
    }

    static func score(_ needle: String, in text: String?) -> Int? {
        guard let text = text?.lowercased(), !text.isEmpty, let range = text.range(of: needle) else { return nil }
        if range.lowerBound == text.startIndex { return 50 }
        let before = text[text.index(before: range.lowerBound)]
        return before.isLetter || before.isNumber ? 0 : 25
    }
}

// MARK: - Names you give windows

/// A name given to a window. It follows the window while it exists and, when the app
/// restarts and reopens its windows, finds the same window again by title (or by place,
/// when that's unambiguous).
public struct WindowName: Codable, Equatable, Sendable {
    public var name: String
    public var bundleID: String
    public var windowID: UInt32
    /// The window's own title when last seen.
    public var title: String
    public var frame: CGRect
    public var lastSeen: Date

    public init(name: String, bundleID: String, windowID: UInt32, title: String, frame: CGRect, lastSeen: Date) {
        self.name = name
        self.bundleID = bundleID
        self.windowID = windowID
        self.title = title
        self.frame = frame
        self.lastSeen = lastSeen
    }
}

public enum WindowNaming {
    public struct Live: Sendable, Equatable {
        public let id: CGWindowID
        public let bundleID: String
        public let title: String
        public let frame: CGRect
        public init(id: CGWindowID, bundleID: String, title: String, frame: CGRect) {
            self.id = id
            self.bundleID = bundleID
            self.title = title
            self.frame = frame
        }
    }

    /// Matches stored names to the windows open now. Returns the name for each window that has
    /// one, and the stored list updated (window ids followed, titles refreshed, names whose
    /// window hasn't been seen for `forgetAfter` dropped).
    public static func assign(_ names: [WindowName], to windows: [Live], now: Date = Date(),
                              forgetAfter: TimeInterval = 14 * 86400) -> (names: [CGWindowID: String], updated: [WindowName]) {
        var updated = names
        var result: [CGWindowID: String] = [:]
        var claimed = Set<CGWindowID>()
        let byID = Dictionary(windows.map { ($0.id, $0) }, uniquingKeysWith: { a, _ in a })

        var matched = Set<Int>()
        // 1. The window is still open (same id, same app).
        for index in updated.indices {
            guard let live = byID[updated[index].windowID], live.bundleID == updated[index].bundleID, !claimed.contains(live.id) else { continue }
            claimed.insert(live.id)
            matched.insert(index)
            result[live.id] = updated[index].name
            updated[index].title = live.title.isEmpty ? updated[index].title : live.title
            updated[index].frame = live.frame
            updated[index].lastSeen = now
        }
        // 2. The window was reopened (app restart): same app and exact title, or the same
        //    place when it's the only window of that app in that place.
        for index in updated.indices where !matched.contains(index) {
            let stored = updated[index]
            let candidates = windows.filter { $0.bundleID == stored.bundleID && !claimed.contains($0.id) }
            var match: Live?
            if !stored.title.isEmpty {
                let sameTitle = candidates.filter { $0.title == stored.title }
                if sameTitle.count == 1 { match = sameTitle[0] }
            }
            if match == nil {
                let samePlace = candidates.filter { close($0.frame, stored.frame) }
                if samePlace.count == 1, candidates.count == 1 { match = samePlace[0] }
            }
            guard let found = match else { continue }
            claimed.insert(found.id)
            result[found.id] = stored.name
            updated[index].windowID = found.id
            updated[index].title = found.title.isEmpty ? stored.title : found.title
            updated[index].frame = found.frame
            updated[index].lastSeen = now
        }
        updated.removeAll { now.timeIntervalSince($0.lastSeen) > forgetAfter }
        return (result, updated)
    }

    static func close(_ a: CGRect, _ b: CGRect) -> Bool {
        abs(a.minX - b.minX) <= 4 && abs(a.minY - b.minY) <= 4 && abs(a.width - b.width) <= 4 && abs(a.height - b.height) <= 4
    }
}

// MARK: - Scrolling the cards

/// The cards run sideways, but a mouse wheel or two fingers moved up and down should scroll them
/// too. Scrolling down (content moving up, a negative delta) goes further along, as scrolling right does.
public enum SwitcherScroll {
    /// The sideways delta to use for a scroll that went mostly up or down, or nil to leave it as it is.
    public static func sideways(dx: Double, dy: Double) -> Double? {
        abs(dy) > abs(dx) ? dy : nil
    }

    /// Where the cards' scroll position lands after `delta` (points for a trackpad, lines for a
    /// wheel notch), kept within the cards. A negative delta moves further along.
    public static func offset(from current: Double, delta: Double, precise: Bool, content: Double, visible: Double) -> Double {
        let points = precise ? delta : delta * 40
        return min(max(current - points, 0), max(content - visible, 0))
    }
}
