// Helpers for capturing real macOS 26 references over the model's own wallpaper.
//   stage backdrop <image> <marker>   a full-screen window showing the image at the normal level, so
//                                      the menu bar, the Dock and any app made active draw over it;
//                                      stays until <marker> exists (or 150 s)
//   stage menu <x> <y> <out.png>        pops the desktop's right-click menu (a real NSMenu with Finder's
//                                      items) at x, y (points from the top left) and captures the screen
//                                      region around it, with its shadow, over whatever is behind
//   stage windows <owner>               on-screen windows of an app: id x y w h layer name
import AppKit

let args = CommandLine.arguments
func screenTop() -> CGFloat { NSScreen.screens.first!.frame.maxY }

switch args.count > 1 ? args[1] : "" {
case "backdrop":
    let app = NSApplication.shared
    app.setActivationPolicy(.accessory)
    let screen = NSScreen.screens.first!
    let image = NSImage(contentsOfFile: args[2])!
    let win = NSWindow(contentRect: screen.frame, styleMask: [.borderless], backing: .buffered, defer: false)
    let view = NSImageView(frame: NSRect(origin: .zero, size: screen.frame.size))
    view.image = image
    view.imageScaling = .scaleAxesIndependently
    win.contentView = view
    win.level = .normal
    win.isReleasedWhenClosed = false
    win.ignoresMouseEvents = true
    win.collectionBehavior = [.canJoinAllSpaces, .stationary]
    win.setFrame(screen.frame, display: true)
    win.orderFrontRegardless()
    let marker = args[3]
    let start = Date()
    Timer.scheduledTimer(withTimeInterval: 0.1, repeats: true) { _ in
        if FileManager.default.fileExists(atPath: marker) || Date().timeIntervalSince(start) > 150 { exit(0) }
    }
    print("backdrop", win.windowNumber); fflush(stdout)
    app.run()

case "menu":
    let app = NSApplication.shared
    app.setActivationPolicy(.accessory)
    app.appearance = NSAppearance(named: .darkAqua)
    let x = CGFloat(Double(args[2])!), y = CGFloat(Double(args[3])!), out = args[4]
    let menu = NSMenu()
    for t in ["New Folder", "-", "Get Info", "-", "Change Wallpaper…", "Edit Widgets…", "-", "Use Stacks", "Sort By", "Show View Options"] {
        if t == "-" { menu.addItem(.separator()); continue }
        let i = NSMenuItem(title: t, action: t == "Get Info" ? nil : #selector(NSObject.description), keyEquivalent: "")
        if t == "Sort By" { let s = NSMenu(); s.addItem(withTitle: "Name", action: nil, keyEquivalent: ""); i.submenu = s }
        menu.addItem(i)
    }
    let me = ProcessInfo.processInfo.processIdentifier
    let timer = Timer(timeInterval: 0.9, repeats: false) { _ in
        let info = CGWindowListCopyWindowInfo([.optionOnScreenOnly], kCGNullWindowID) as! [[String: Any]]
        for w in info where (w["kCGWindowOwnerPID"] as? Int32) == me {
            let b = w["kCGWindowBounds"] as! [String: CGFloat]
            let m: CGFloat = 40
            let rect = "\(Int(b["X"]! - m)),\(Int(b["Y"]! - m)),\(Int(b["Width"]! + 2 * m)),\(Int(b["Height"]! + 2 * m))"
            let p = Process(); p.executableURL = URL(fileURLWithPath: "/usr/sbin/screencapture"); p.arguments = ["-x", "-R\(rect)", out]
            try? p.run(); p.waitUntilExit()
            let q = Process(); q.executableURL = URL(fileURLWithPath: "/usr/sbin/screencapture"); q.arguments = ["-x", "-o", "-l\(w["kCGWindowNumber"] as! Int)", out.replacingOccurrences(of: ".png", with: "-win.png")]
            try? q.run(); q.waitUntilExit()
            print("menu", w["kCGWindowNumber"]!, b["X"]!, b["Y"]!, b["Width"]!, b["Height"]!)
            break
        }
        menu.cancelTracking()
    }
    RunLoop.main.add(timer, forMode: .eventTracking)
    RunLoop.main.add(timer, forMode: .default)
    DispatchQueue.main.async {
        menu.popUp(positioning: nil, at: NSPoint(x: x, y: screenTop() - y), in: nil)
        exit(0)
    }
    app.run()

case "windows":
    let info = CGWindowListCopyWindowInfo([.optionOnScreenOnly, .excludeDesktopElements], kCGNullWindowID) as! [[String: Any]]
    for w in info where (w["kCGWindowOwnerName"] as? String) == args[2] {
        let b = w["kCGWindowBounds"] as! [String: CGFloat]
        print(w["kCGWindowNumber"]!, Int(b["X"]!), Int(b["Y"]!), Int(b["Width"]!), Int(b["Height"]!), w["kCGWindowLayer"]!, (w["kCGWindowName"] as? String) ?? "")
    }

default:
    print("stage backdrop <image> <marker> | menu <x> <y> <out.png> | windows <owner>")
}
