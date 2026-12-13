//
//  PanelControls.swift
//  Tutto
//
//  The panel's controls row: which cards become its icon buttons, and which of the converter's
//  actions Compress and Convert open (2026-12-12: "separate compress and convert ... let
//  another convert button be showed such that convert/compress dont have to go under the same one").
//

import Foundation

/// What a drop on the converter's card does.
public enum ConverterPanelMode: String, CaseIterable, Sendable {
    case compress, convert, resize, crop

    public var title: String { rawValue.capitalized }
}

public enum PanelControls {
    /// The cards that become buttons in the controls row, in their default order.
    public static let ids = ["awake", "clicker", "fan", "sound", "compress", "convert"]
    /// The converter's two buttons.
    public static let compress = "compress"
    public static let convert = "convert"

    /// The actions a converter button's card offers: Compress compresses; Convert converts, and
    /// resizes or crops from its menu. Nil for a control that isn't the converter's.
    public static func modes(for id: String) -> [ConverterPanelMode]? {
        switch id {
        case compress: [.compress]
        case convert: [.convert, .resize, .crop]
        default: nil
        }
    }

    /// The action a converter button's card opens on, given the one used last: Compress always
    /// compresses; Convert keeps resizing or cropping when that was chosen last, and otherwise converts.
    public static func mode(for id: String, last: ConverterPanelMode) -> ConverterPanelMode? {
        guard let modes = modes(for: id) else { return nil }
        return modes.contains(last) ? last : modes[0]
    }
}
