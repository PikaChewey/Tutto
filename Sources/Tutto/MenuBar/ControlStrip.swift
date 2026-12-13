//
//  ControlStrip.swift
//  Tutto
//
//  The controls as one row of icon buttons. Stay awake, the auto clicker, the fan, Sound,
//  Compress and Convert each become an icon on one card, the tools bar's twin (2026-12-12:
//  "make the icons smaller ... the new icons should only contain the icons themselves ... the text
//  should show up as a hover effect ... similar to capture area, scrolling capture, clipboard
//  history"). Pointing at one slides the tools bar's lens under it and floats the same label over
//  the panel: its name, its state, and its keys when it has them. A click opens that control, as the
//  panel always drew it, under the row, and a second click (or another icon) closes it. The open
//  one's icon is in the accent; one that's doing something wears an accent dot. Files dragged over
//  Compress or Convert open it, so dropping still works in one move.
//
//  It was a row of 56 pt chips with each name under its icon (2026-11-21, layout A of the
//  shorter-panel studies), and before that the controls were cards of their own.
//
//  The Customize page still orders and hides each control: the buttons follow that order, and the
//  row sits where the first of them is.
//

import SwiftUI
import TuttoKit

enum ControlStrip {
    /// The row's id among the cards (never saved; the layout keeps each control's own id).
    static let id = "strip.controls"
    /// The cards that become buttons.
    static let ids = PanelControls.ids

    /// Its name, as the label over the row says it.
    static func title(_ id: String) -> String {
        switch id {
        case "awake": "Stay Awake"
        case "clicker": "Auto Clicker"
        case "fan": "Fan"
        case "sound": "Sound"
        case PanelControls.convert: "Convert"
        default: "Compress"
        }
    }

    /// Its icon: one weight and size across the row, each picked from renders of the real panel at
    /// 1x and 2x, light and dark (DESIGN.md, "Controls row").
    static func symbol(_ id: String) -> String {
        #if DEBUG
        if let set = iconStudy, let symbol = studySets[set]?[id] { return symbol }
        #endif
        return switch id {
        case "awake": "cup.and.heat.waves"
        case "clicker": "cursorarrow.click.2"
        case "fan": "fan"
        case "sound": "speaker.wave.2"
        case PanelControls.convert: "rectangle.2.swap"
        default: "arrow.down.right.and.arrow.up.left"
        }
    }

    #if DEBUG
    /// Snapshots: the row drawn with one of the icon sets it was picked from (`control-icons:a`).
    nonisolated(unsafe) static var iconStudy: String?
    static let studySets: [String: [String: String]] = [
        "a": ["awake": "cup.and.heat.waves", "clicker": "cursorarrow.click.2", "fan": "fan", "sound": "speaker.wave.2",
              "compress": "arrow.down.right.and.arrow.up.left", "convert": "arrow.triangle.2.circlepath"],
        "b": ["awake": "eye", "clicker": "cursorarrow.rays", "fan": "wind", "sound": "waveform",
              "compress": "arrow.down.and.line.horizontal.and.arrow.up", "convert": "arrow.left.arrow.right"],
        "c": ["awake": "mug", "clicker": "cursorarrow.click", "fan": "fan.desk", "sound": "hifispeaker",
              "compress": "rectangle.compress.vertical", "convert": "rectangle.2.swap"],
    ]
    #endif

    /// Its state in a word or two for the label, and whether that's something running.
    @MainActor static func state(_ id: String, model: AppModel) -> (text: String?, live: Bool) {
        switch id {
        case "awake":
            return model.awake?.isRunning == true ? ("On", true) : ("Off", false)
        case "clicker":
            guard let clicker = model.clicker else { return (nil, false) }
            if clicker.isOn { return ("Clicking", true) }
            return ("\(Int(clicker.settings.clicksPerSecond.rounded())) CPS", false)
        case "fan":
            guard let sensors = model.sensors, let fan = sensors.fans.first else { return ("Auto", false) }
            let held: Bool = switch sensors.commands[fan.index] {
            case .none, .auto?: false
            default: true
            }
            let speed = fan.isStopped ? "Off" : "\(Format.number(Int(fan.currentRPM))) rpm"
            return (speed, held)
        case "sound":
            guard let sound = model.sound else { return (nil, false) }
            let playing = sound.apps.filter { sound.usingAudio.contains($0.bundleID) }.count
            if playing > 0 { return ("\(playing) playing", false) }
            return (sound.apps.isEmpty ? "Quiet" : "\(sound.apps.count) apps", false)
        default:
            guard let converter = model.converter else { return (nil, false) }
            let compresses = id == PanelControls.compress
            if converter.working != nil, converter.workingCompresses == compresses {
                return ("\(Int((converter.progress * 100).rounded())) %", true)
            }
            if compresses {
                if converter.zips { return ("Zip", false) }
                return converter.savedBytes > 0 ? ("\(ConverterModule.bytes(Int(converter.savedBytes))) saved", false) : (nil, false)
            }
            // "to PNG"; after resize or crop was chosen in its menu, "Resize to Half", "Crop to 16:9".
            let mode = PanelControls.mode(for: id, last: converter.panelMode) ?? .convert
            if mode == .convert { return ("to \(converter.panelFormat.title)", false) }
            let verb = converter.verb(mode)
            return (verb.prefix(1).uppercased() + verb.dropFirst(), false)
        }
    }

    /// The keys that do its job from anywhere, when there are any.
    @MainActor static func shortcut(_ id: String, model: AppModel) -> KeyShortcut? {
        switch id {
        case "clicker": model.shortcuts.shortcut(for: .toggleClicker)
        case PanelControls.convert: model.shortcuts.shortcut(for: .convertFiles)
        default: nil
        }
    }
}

/// The panel's cards after folding: the controls into one row of buttons, and the Bluetooth
/// devices into the battery card when they sit right under it.
struct PanelFold {
    var slots: [WidgetSlot]
    var chips: [String] = []
    var devicesInBattery = false

    init(_ slots: [WidgetSlot], editing: Bool) {
        var slots = slots
        // On the Customize page the devices card stays its own, to pick up and move.
        if !editing, let battery = slots.firstIndex(where: { $0.id == "battery" }), slots[battery].size == .wide,
           battery + 1 < slots.count, slots[battery + 1].id == "devices" {
            slots.remove(at: battery + 1)
            devicesInBattery = true
        }
        chips = slots.map(\.id).filter(ControlStrip.ids.contains)
        if let first = slots.firstIndex(where: { ControlStrip.ids.contains($0.id) }) {
            slots[first] = WidgetSlot(id: ControlStrip.id, size: .wide)
            slots.removeAll { ControlStrip.ids.contains($0.id) }
        }
        self.slots = slots
    }
}

/// The buttons, and under them the control that's open.
struct ControlStripView: View {
    var model: AppModel
    var ids: [String]
    var editing: PanelEditing?
    @State private var open: String?
    /// The control under the pointer (or under files being dragged): its label floats above the row.
    @State private var hovered: String? = ControlStripView.startsHovered
    @Environment(\.accessibilityReduceMotion) private var reduceMotion
    /// Liquid Glass: the one lens that glides from icon to icon, as on the tools bar.
    @Namespace private var lens

    /// The tools bar's metrics: the same card, icon and lens.
    private static let inset: CGFloat = 6
    private static let gap: CGFloat = 2

    /// Snapshots: the control drawn open (`control-open:<id>`), and one under the pointer (`control-hover:<id>`).
    nonisolated(unsafe) static var startsOpen: String?
    nonisolated(unsafe) static var startsHovered: String?
    #if DEBUG
    /// The click probe: which control is open.
    nonisolated(unsafe) static var probeOpen: String?
    #endif

    private var shown: String? {
        let id = open ?? Self.startsOpen
        return id.flatMap { ids.contains($0) ? $0 : nil }
    }

    /// Each button exactly an equal share of the cards' width, less the card's inset and the gaps.
    private var tile: CGFloat {
        let count = CGFloat(max(ids.count, 1))
        return (PanelGrid.content - 2 * Self.inset - Self.gap * (count - 1)) / count
    }

    var body: some View {
        let tile = tile
        // Read here, so the label follows a state that changes under the pointer (the fan's speed).
        let label = hovered.flatMap { id in ids.firstIndex(of: id).map { (id, $0, ControlStrip.state(id, model: model)) } }
        let shortcut = hovered.flatMap { ControlStrip.shortcut($0, model: model) }
        VStack(alignment: .leading, spacing: PanelGrid.gap) {
            HStack(spacing: Self.gap) {
                ForEach(ids, id: \.self) { id in
                    Editable(id: id, editing: editing, radius: 11) {
                        button(id)
                            .frame(width: tile)
                            .probeFrame("chip.\(id)")
                    }
                }
            }
            .padding(.horizontal, Self.inset)
            .padding(.vertical, 4)
            .frame(width: PanelGrid.content)
            .cardSurface(radius: 12)
            // The label is drawn by the panel, over everything, as the tools bar's is: inside the scroll
            // area it would be cut off at the top or covered by the next card's glass.
            .anchorPreference(key: ToolHoverKey.self, value: .bounds) { bar in
                guard editing == nil, let label else { return nil }
                let (id, index, state) = label
                return ToolHover(id: "control.\(id)", title: ControlStrip.title(id), detail: state.text, live: state.live,
                                 shortcut: shortcut, lit: 0, bar: bar,
                                 center: Self.inset + CGFloat(index) * (tile + Self.gap) + tile / 2, top: -30)
            }
            if let shown {
                control(shown)
                    .transition(.asymmetric(insertion: .opacity.animation(.easeOut(duration: 0.18).delay(0.06)),
                                            removal: .opacity.animation(.easeOut(duration: 0.08))))
                    .id(shown)
            }
        }
        // The sound and fan states are read only while the row is on screen.
        .background(VisibilityReader { visible in
            if let sound = model.sound, ids.contains("sound") { visible ? sound.begin() : sound.end() }
            if let sensors = model.sensors, ids.contains("fan") { visible ? sensors.begin() : sensors.end() }
        })
    }

    private func button(_ id: String) -> some View {
        let state = ControlStrip.state(id, model: model)
        let selected = shown == id
        let lit = hovered == id
        return Button { toggle(id) } label: {
            Image(systemName: ControlStrip.symbol(id))
                .font(.system(size: 14.5))
                // The open one in the accent: the card under the row is its.
                .foregroundStyle(selected ? Color.themeAccent : Color.ink)
                // Doing something (awake, clicking, the fan held, a job running): an accent dot.
                .overlay(alignment: .topTrailing) {
                    if state.live {
                        Circle().fill(Color.themeAccent)
                            .frame(width: 5, height: 5)
                            .offset(x: 5, y: -2)
                            .transition(.scale.combined(with: .opacity))
                    }
                }
                // Under the lens the icon swells a little, as if magnified.
                .scaleEffect(ThemeStore.liquid && lit ? 1.14 : 1)
                .frame(maxWidth: .infinity)
                .frame(height: 30)
                .background {
                    if ThemeStore.liquid {
                        if lit {
                            LiquidFill(shape: RoundedRectangle(cornerRadius: 11, style: .continuous), raise: 1.5)
                                .matchedGeometryEffect(id: "lens", in: lens)
                        }
                    } else {
                        RoundedRectangle(cornerRadius: Radius.of(8), style: .continuous)
                            .fill(lit ? Color.ink.opacity(0.08) : .clear)
                    }
                }
                .animation(reduceMotion ? nil : .spring(duration: 0.3, bounce: 0.18), value: hovered)
                .animation(Motion.lens(reduceMotion: reduceMotion), value: selected)
                .animation(Motion.micro, value: state.live)
                .contentShape(Rectangle())
        }
        .buttonStyle(PressStyle())
        .onHover { inside in
            if inside { hovered = id } else if hovered == id { hovered = nil }
        }
        // Files dragged over Compress or Convert open it, its label up, to drop on its well.
        .onDrop(of: [.fileURL], isTargeted: Binding(get: { false }, set: { over in
            guard PanelControls.modes(for: id) != nil else { return }
            if over {
                hovered = id
                if shown != id { toggle(id) }
            } else if hovered == id {
                hovered = nil
            }
        })) { _ in false }
        .accessibilityLabel(ControlStrip.title(id))
        .accessibilityValue(state.text ?? "")
        .accessibilityAddTraits(selected ? .isSelected : [])
    }

    private func toggle(_ id: String) {
        Self.startsOpen = nil
        withAnimation(reduceMotion ? nil : Motion.snappy) { open = shown == id ? nil : id }
        #if DEBUG
        Self.probeOpen = open
        #endif
    }

    @ViewBuilder
    private func control(_ id: String) -> some View {
        switch id {
        case "sound": if let sound = model.sound, SoundModule.isSupported { SoundCard(sound: sound) }
        case PanelControls.compress, PanelControls.convert:
            if let converter = model.converter { ConvertCard(converter: converter, control: id, placeholder: editing != nil) }
        default: ControlRows(model: model, ids: [id], editing: nil)
        }
    }
}

extension View {
    /// The click probe's map of where things are (window, top-left origin); nothing in a release build.
    @ViewBuilder
    func probeFrame(_ key: String) -> some View {
        #if DEBUG
        onGeometryChange(for: CGRect.self) { $0.frame(in: .global) } action: { ClickProbe.frames[key] = $0 }
        #else
        self
        #endif
    }
}
