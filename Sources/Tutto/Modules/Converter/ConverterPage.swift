//
//  ConverterPage.swift
//  Tutto
//
//  Tools › Convert: the ways in (the panel's card, the window, the wheel, Finder), how hard
//  Compress works by default, and where results go.
//

import SwiftUI
import TuttoKit

struct ConverterPage: View {
    @Bindable var model: AppModel

    var body: some View {
        VStack(alignment: .leading, spacing: 0) {
            PageHeader(title: "Convert",
                       subtitle: "Pictures, video, PDFs and sound smaller, in other formats, resized or cropped, on this Mac, when you ask.",
                       module: .converter)
            if let converter = model.converter {
                ConverterSettings(converter: converter, model: model)
            } else {
                ModuleOffView(module: .converter, model: model)
            }
        }
    }
}

private struct ConverterSettings: View {
    @Bindable var converter: ConverterModule
    @Bindable var model: AppModel

    var body: some View {
        VStack(alignment: .leading, spacing: 22) {
            InkGroup("Ways in") {
                LabeledRow("The panel's Convert & Compress card", detail: "Drag files over the panel and the card becomes Compress, Convert, Resize and Crop: drop on one (the panel stays open). At rest it shows what a drop does, with a menu to change it; click it to choose files. Drop on Tutto's menu bar icon for the action shown. Compress can make a .zip instead; archives dropped on it are unpacked. ⌥ when you drop opens the window instead.") {
                    EmptyView()
                }
                Hairline().opacity(0.6)
                LabeledRow("Convert window", detail: "Drop files, pick a format, a size or a shape, or Compress with its settings.") {
                    HStack(spacing: 8) {
                        Button("Open") { ConvertWindowController.shared.show(module: converter) }
                            .buttonStyle(OutlineButtonStyle(compact: true))
                        ShortcutRecorder(action: .convertFiles, model: model)
                    }
                }
                Hairline().opacity(0.6)
                LabeledRow("Tap ⇧ while dragging files",
                           detail: "A wheel of formats opens at the pointer, Compress in the middle; drop on one. Tap ⇧ again, or drop anywhere else, and it closes.") {
                    InkSwitch(isOn: $converter.wheelEnabled, label: "Wheel while dragging")
                }
                Hairline().opacity(0.6)
                LabeledRow("Finder", detail: "Right-click files › Convert: the formats they can become, Compress, Resize, Crop, and More… for this window.") {
                    EmptyView()
                }
            }
            InkGroup("Compress, by default") {
                LabeledRow("Picture quality", detail: "JPEG, HEIC and AVIF. PNGs become palette PNGs when that looks the same.") {
                    HStack(spacing: 8) {
                        Slider(value: Binding(get: { converter.settings.imageQuality }, set: { converter.settings.imageQuality = ($0 * 20).rounded() / 20 }),
                               in: 0.1...1)
                            .frame(width: 140)
                        Text("\(Int((converter.settings.imageQuality * 100).rounded())) %")
                            .font(.system(size: 12, weight: .medium).monospacedDigit())
                            .frame(width: 40, alignment: .trailing)
                    }
                }
                Hairline().opacity(0.6)
                LabeledRow("Pictures' longest side") {
                    Picker("", selection: Binding(get: { converter.settings.imageMaxSide ?? 0 }, set: { converter.settings.imageMaxSide = $0 == 0 ? nil : $0 })) {
                        ForEach(CompressionSettings.imageSides, id: \.self) { side in Text(side.map { "\(String($0)) px" } ?? "As it is").tag(side ?? 0) }
                    }
                    .labelsHidden()
                    .fixedSize()
                }
                Hairline().opacity(0.6)
                LabeledRow("Remove location and camera details", detail: "From compressed pictures (the picture is turned upright first).") {
                    InkSwitch(isOn: $converter.settings.removeImageDetails, label: "Remove location and camera details")
                }
                Hairline().opacity(0.6)
                LabeledRow("Video") {
                    HStack(spacing: 8) {
                        InkSegmented(selection: $converter.settings.videoQuality,
                                     options: CompressionSettings.VideoQuality.allCases.map { ($0, $0.title) })
                            .fixedSize()
                        Picker("", selection: Binding(get: { converter.settings.videoMaxHeight ?? 0 }, set: { converter.settings.videoMaxHeight = $0 == 0 ? nil : $0 })) {
                            ForEach(CompressionSettings.videoHeights, id: \.self) { height in
                                Text(height.map { $0 == 2160 ? "4K" : "\(String($0))p" } ?? "As it is").tag(height ?? 0)
                            }
                        }
                        .labelsHidden()
                        .fixedSize()
                    }
                }
                Hairline().opacity(0.6)
                LabeledRow("Video codec", detail: converter.settings.videoCodec == .h264 ? "H.264 plays everywhere." : "HEVC is about half the size; most current devices play it.") {
                    InkSegmented(selection: $converter.settings.videoCodec, options: CompressionSettings.VideoCodec.allCases.map { ($0, $0.title) })
                        .fixedSize()
                }
                Hairline().opacity(0.6)
                LabeledRow("PDFs", detail: converter.settings.pdfLevel == .light
                           ? "Light: pictures inside become JPEG at full resolution; prints as before."
                           : "Strong: pictures inside also come down to screen resolution; for email.") {
                    InkSegmented(selection: $converter.settings.pdfLevel, options: CompressionSettings.PDFLevel.allCases.map { ($0, $0.title) })
                        .fixedSize()
                }
                Hairline().opacity(0.6)
                LabeledRow("Sound", detail: "Compressed sound becomes AAC in an M4A file.") {
                    Picker("", selection: $converter.settings.audioKbps) {
                        ForEach(CompressionSettings.audioRates, id: \.self) { rate in Text("\(rate) kbps").tag(rate) }
                    }
                    .labelsHidden()
                    .fixedSize()
                }
            }
            InkGroup("When it's done") {
                LabeledRow("Converting replaces the original",
                           detail: "HEIC to PNG leaves just the PNG; the original goes to the Trash and Undo puts it back. A video's sound or a GIF of it, and a PDF's text or pages, keep the file they came from.") {
                    InkSwitch(isOn: $converter.replaceOnConvert, label: "Converting replaces the original")
                }
                Hairline().opacity(0.6)
                LabeledRow("Show the results in Finder", detail: "Otherwise a note says what was made; click it to show them.") {
                    InkSwitch(isOn: $converter.revealWhenDone, label: "Show results in Finder")
                }
                if converter.savedBytes > 0 {
                    Hairline().opacity(0.6)
                    LabeledRow("Saved so far", detail: "Bytes Tutto's compressing has saved.") {
                        Text(SavedBytes.text(converter.savedBytes))
                            .font(.system(size: 13, weight: .semibold).monospacedDigit())
                            .foregroundStyle(Color.ink)
                    }
                }
            }
            InkGroup("What it can make") {
                ForEach(FileKind.allCases.filter { $0 != .other }, id: \.self) { kind in
                    LabeledRow(kind.title, detail: ConvertPlanner.targets(for: kind).map(\.title).joined(separator: ", ")
                               + (ConvertPlanner.canCompress(kind) ? " · Compress" : "")) { EmptyView() }
                    if kind != .subtitles { Hairline().opacity(0.6) }
                }
            }
        }
    }
}
