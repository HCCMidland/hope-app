import Foundation

/// Joins sermons, series and themes, the same way the web app does:
/// a message's themes are its series' themes plus any given to it in the editor.
struct SermonIndex {
    struct SeriesEntry: Identifiable, Hashable {
        let id: String            // series title
        let info: Series
        let isCurrent: Bool
        let messages: [MessageEntry]
        let themes: [String]
        var title: String { info.title ?? "" }
        /// The series image, or the first message's YouTube thumbnail.
        var cover: URL? {
            if let img = info.image, !img.isEmpty { return AppConfig.resolve(img) }
            return messages.last.map { YouTube.thumbnail($0.id) }
        }
        /// What the series player plays: its playlist, or the channel's newest uploads.
        func playlist(channelId: String?) -> String? {
            if let p = info.playlistId, !p.isEmpty { return p }
            return channelId.map { YouTube.uploadsPlaylist(channelId: $0) }
        }
    }

    struct MessageEntry: Identifiable, Hashable {
        let message: Message
        let themes: [String]
        var id: String { message.id }
        var title: String { message.title ?? "Message" }
        var seriesTitle: String { message.series ?? "" }
        var dateText: String { DateUtil.short(message.date) }
        var searchText: String {
            ([message.title, message.ref, message.series, message.speaker, message.summary].compactMap { $0 } + themes)
                .joined(separator: " ").lowercased()
        }
    }

    struct ThemeEntry: Identifiable, Hashable {
        let name: String
        let description: String?
        let messages: [MessageEntry]
        let series: [SeriesEntry]
        var id: String { name }
    }

    let messages: [MessageEntry]
    let series: [SeriesEntry]       // current series first
    let themes: [ThemeEntry]

    static let empty = SermonIndex(updates: nil, messages: [], themes: ThemesFile())

    init(updates: Updates?, messages raw: [Message], themes file: ThemesFile) {
        let editorThemes = (file.themes ?? []).compactMap { t -> ThemesFile.ThemeInfo? in
            guard let n = t.name?.trimmingCharacters(in: .whitespaces), !n.isEmpty else { return nil }
            return ThemesFile.ThemeInfo(name: n, description: t.description)
        }
        var canonical: [String: String] = [:]
        for t in editorThemes { canonical[t.name!.lowercased()] = t.name! }
        func norm(_ n: String) -> String {
            let t = n.trimmingCharacters(in: .whitespaces)
            return canonical[t.lowercased()] ?? t
        }

        var allSeries: [(Series, Bool)] = []
        if let c = updates?.currentSeries, !(c.title ?? "").isEmpty { allSeries.append((c, true)) }
        for s in updates?.series ?? [] where !(s.title ?? "").isEmpty { allSeries.append((s, false)) }
        let seriesThemes = Dictionary(allSeries.map { ($0.0.title!, ($0.0.themes ?? []).map(norm)) }, uniquingKeysWith: { a, _ in a })

        var extra: [String: [String]] = [:]
        for m in file.messages ?? [] {
            guard let id = YouTube.videoId(from: m.video) else { continue }
            extra[id, default: []] += m.themes ?? []
        }

        let entries: [MessageEntry] = raw.map { m in
            var seen = Set<String>()
            let ts = ((seriesThemes[m.series ?? ""] ?? []) + (extra[m.id] ?? []).map(norm))
                .filter { !$0.isEmpty && seen.insert($0).inserted }
            return MessageEntry(message: m, themes: ts)
        }
        messages = entries

        series = allSeries.map { s, current in
            SeriesEntry(id: s.title!, info: s, isCurrent: current,
                        messages: entries.filter { $0.message.series == s.title },
                        themes: seriesThemes[s.title!] ?? [])
        }

        // Editor order first, then any theme typed only on a series or message.
        var names = editorThemes.map { $0.name! }
        for n in series.flatMap(\.themes) + entries.flatMap(\.themes) where !names.contains(n) { names.append(n) }
        let seriesList = series
        themes = names.compactMap { name in
            let ms = entries.filter { $0.themes.contains(name) }
            let ss = seriesList.filter { $0.themes.contains(name) }
            guard !ms.isEmpty || !ss.isEmpty else { return nil }
            return ThemeEntry(name: name, description: editorThemes.first { $0.name == name }?.description,
                              messages: ms, series: ss)
        }
    }

    var current: SeriesEntry? { series.first { $0.isCurrent } }
    var pastSeries: [SeriesEntry] { series.filter { !$0.isCurrent } }
    func message(_ id: String) -> MessageEntry? { messages.first { $0.id == id } }
    func series(titled title: String) -> SeriesEntry? { series.first { $0.title == title } }
    func theme(_ name: String) -> ThemeEntry? { themes.first { $0.name == name } }

    /// Every word must match; exact phrase matches in the title or Scripture come first.
    func search(_ query: String) -> (themes: [ThemeEntry], messages: [MessageEntry]) {
        let words = query.lowercased().split(separator: " ").map(String.init)
        guard !words.isEmpty else { return ([], []) }
        let phrase = words.joined(separator: " ")
        func rank(_ m: MessageEntry) -> Int {
            if "\(m.title) \(m.message.ref ?? "")".lowercased().contains(phrase) { return 0 }
            return m.searchText.contains(phrase) ? 1 : 2
        }
        let found = messages.filter { m in words.allSatisfy { m.searchText.contains($0) } }
            .enumerated().sorted { (rank($0.element), $0.offset) < (rank($1.element), $1.offset) }.map(\.element)
        let ts = themes.filter { t in words.allSatisfy { t.name.lowercased().contains($0) } }
        return (ts, found)
    }
}
