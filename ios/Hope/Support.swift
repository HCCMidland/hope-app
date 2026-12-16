import SwiftUI

enum AppConfig {
    /// Where the editor publishes. Content (sermons, plans, announcements) is read from here.
    static let siteURL = URL(string: "https://hopemidland.netlify.app/")!
    static let contentURL = siteURL.appendingPathComponent("content")

    /// Turns "assets/joseph.jpg" from the editor into a full web address.
    static func resolve(_ path: String?) -> URL? {
        guard let path, !path.isEmpty else { return nil }
        if let url = URL(string: path), url.scheme != nil { return url }
        return URL(string: path.hasPrefix("/") ? String(path.dropFirst()) : path, relativeTo: siteURL)?.absoluteURL
    }
}

// MARK: - Brand

extension Color {
    init(hex: UInt32) {
        self.init(red: Double((hex >> 16) & 0xff) / 255, green: Double((hex >> 8) & 0xff) / 255, blue: Double(hex & 0xff) / 255)
    }
    static let slate = Color(hex: 0x434f53)
    static let slateDeep = Color(hex: 0x2e373a)
    static let ink = Color(hex: 0x252727)
    static let cream = Color(hex: 0xf8f6f0)
    static let hopeRed = Color(hex: 0xed4452)
    static let hopeBlue = Color(hex: 0x0a79be)
    static let navy = Color(hex: 0x002d43)
    static let muted = Color(hex: 0x7b8588)
    static let line = Color(hex: 0xe6e2d8)
    static let pink = Color(hex: 0xffb3ba)
}

extension Font {
    /// The church brand uses Poppins. Until its font files are added to the app this uses
    /// Apple's system font; swap the name here to change every screen at once.
    static func hope(_ size: CGFloat, _ weight: Font.Weight = .regular) -> Font {
        if UIFont(name: "Poppins-Regular", size: size) != nil {
            let name: String
            switch weight {
            case .black, .heavy: name = "Poppins-ExtraBold"
            case .bold: name = "Poppins-Bold"
            case .semibold: name = "Poppins-SemiBold"
            case .medium: name = "Poppins-Medium"
            default: name = "Poppins-Regular"
            }
            return .custom(name, size: size)
        }
        return .system(size: size, weight: weight)
    }
}

// MARK: - Dates

enum DateUtil {
    private static let isoFormatter: DateFormatter = {
        let f = DateFormatter()
        f.calendar = Calendar(identifier: .gregorian)
        f.locale = Locale(identifier: "en_US_POSIX")
        f.dateFormat = "yyyy-MM-dd"
        return f
    }()

    static func iso(_ date: Date) -> String { isoFormatter.string(from: date) }
    static func todayISO() -> String { iso(Date()) }
    static func parse(_ s: String?) -> Date? { s.flatMap { isoFormatter.date(from: String($0.prefix(10))) } }

    /// "Dec 14, 2026"
    static func short(_ s: String?) -> String {
        guard let d = parse(s) else { return "" }
        return d.formatted(.dateTime.month(.abbreviated).day().year())
    }
    /// "December 14, 2026"
    static func long(_ s: String?) -> String {
        guard let d = parse(s) else { return "" }
        return d.formatted(.dateTime.month(.wide).day().year())
    }
}

// MARK: - YouTube

enum YouTube {
    static func thumbnail(_ id: String) -> URL { URL(string: "https://i.ytimg.com/vi/\(id)/mqdefault.jpg")! }
    static func uploadsPlaylist(channelId: String) -> String { "UU" + channelId.dropFirst(2) }
    static func watchURL(_ id: String) -> URL { URL(string: "https://www.youtube.com/watch?v=\(id)")! }
    static func playlistURL(_ id: String) -> URL { URL(string: "https://www.youtube.com/playlist?list=\(id)")! }

    /// Accepts a YouTube link in any common form, or a bare video ID.
    static func videoId(from text: String?) -> String? {
        guard let text = text?.trimmingCharacters(in: .whitespaces), !text.isEmpty else { return nil }
        let pattern = #"(?:youtu\.be/|v=|embed/|shorts/|live/)([\w-]{11})"#
        if let r = text.range(of: pattern, options: .regularExpression) {
            return String(text[r].suffix(11))
        }
        return text.range(of: #"^[\w-]{11}$"#, options: .regularExpression) != nil ? text : nil
    }
}

// MARK: - Sunday live stream (10:00 AM Central)

enum LiveSchedule {
    static let central = TimeZone(identifier: "America/Chicago")!

    /// Live from 9:50 to 11:15 AM Central on Sundays; otherwise the time left until 10 AM next Sunday.
    static func state(at now: Date = Date()) -> (isLive: Bool, next: Date) {
        var cal = Calendar(identifier: .gregorian)
        cal.timeZone = central
        let c = cal.dateComponents([.weekday, .hour, .minute], from: now)
        let mins = (c.hour ?? 0) * 60 + (c.minute ?? 0)
        let isLive = c.weekday == 1 && mins >= 9 * 60 + 50 && mins <= 11 * 60 + 15
        let next = cal.nextDate(after: now, matching: DateComponents(hour: 10, minute: 0, weekday: 1),
                                matchingPolicy: .nextTime) ?? now
        return (isLive, next)
    }
}

// MARK: - Text with lists

/// Paragraphs, with lines starting "1." becoming a numbered list and lines starting "*" or "-" a bulleted one.
enum TextBlock: Hashable {
    case paragraph(String)
    case list(ordered: Bool, items: [String])

    static func parse(_ text: String?) -> [TextBlock] {
        guard let text, !text.isEmpty else { return [] }
        var out: [TextBlock] = []
        for block in text.components(separatedBy: "\n").split(whereSeparator: { $0.trimmingCharacters(in: .whitespaces).isEmpty }) {
            var lines: [String] = []
            var list: (Bool, [String])?
            func flushText() { if !lines.isEmpty { out.append(.paragraph(lines.joined(separator: "\n"))); lines = [] } }
            func flushList() { if let l = list { out.append(.list(ordered: l.0, items: l.1)); list = nil } }
            for raw in block {
                let line = raw.trimmingCharacters(in: .whitespaces)
                if let r = line.range(of: #"^(\d+[.)]|[*•\-])\s+"#, options: .regularExpression) {
                    let ordered = line.first!.isNumber
                    flushText()
                    if list == nil || list!.0 != ordered { flushList(); list = (ordered, []) }
                    list!.1.append(String(line[r.upperBound...]))
                } else {
                    flushList()
                    lines.append(line)
                }
            }
            flushText(); flushList()
        }
        return out
    }

    /// Plain paragraphs split on blank lines.
    static func paragraphs(_ text: String?) -> [String] {
        (text ?? "").components(separatedBy: "\n\n").map { $0.trimmingCharacters(in: .whitespacesAndNewlines) }.filter { !$0.isEmpty }
    }
}

// MARK: - Scripture

enum Scripture {
    /// "Psalm 103:2; Philippians 2:14" -> each passage with a Bible Gateway link.
    static func links(_ refs: String?) -> [(String, URL)] {
        (refs ?? "").split(separator: ";").map { $0.trimmingCharacters(in: .whitespaces) }.filter { !$0.isEmpty }.compactMap { ref in
            var c = URLComponents(string: "https://www.biblegateway.com/passage/")!
            c.queryItems = [URLQueryItem(name: "search", value: ref)]
            return c.url.map { (ref, $0) }
        }
    }
}
