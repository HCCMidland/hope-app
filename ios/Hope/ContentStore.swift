import Foundation
import SwiftUI

/// Downloads the content the editor publishes and keeps a copy on the phone,
/// so the app opens instantly and still works without internet.
@MainActor
final class ContentStore: ObservableObject {
    @Published private(set) var app: AppInfo?
    @Published private(set) var updates: Updates?
    @Published private(set) var plans: [Plan] = []
    @Published private(set) var messages: [Message] = []
    @Published private(set) var themes = ThemesFile()
    @Published private(set) var sermons = SermonIndex.empty
    @Published private(set) var isRefreshing = false
    @Published private(set) var lastError: String?

    private var lastRefresh: Date?
    private let cacheDir: URL = {
        let dir = FileManager.default.urls(for: .applicationSupportDirectory, in: .userDomainMask)[0]
            .appendingPathComponent("content", isDirectory: true)
        try? FileManager.default.createDirectory(at: dir, withIntermediateDirectories: true)
        return dir
    }()

    var hasContent: Bool { app != nil && updates != nil }

    init() {
        loadFromDisk()
    }

    /// Refreshes if the content is more than `maxAge` old (or has never loaded).
    func refreshIfStale(maxAge: TimeInterval = 15 * 60) async {
        if let last = lastRefresh, Date().timeIntervalSince(last) < maxAge, hasContent { return }
        await refresh()
    }

    func refresh() async {
        guard !isRefreshing else { return }
        isRefreshing = true
        defer { isRefreshing = false }

        // The two required files decide success; the rest fall back to what we had.
        async let appData = download("app.json")
        async let updatesData = download("updates.json")
        async let plansData = download("plans.json")
        async let messagesData = download("messages.json")
        async let themesData = download("themes.json")
        let results = await (appData, updatesData, plansData, messagesData, themesData)

        var gotRequired = true
        if let d = results.0, let v = try? JSONDecoder().decode(AppInfo.self, from: d) { app = v; save(d, "app.json") } else { gotRequired = false }
        if let d = results.1, let v = try? JSONDecoder().decode(Updates.self, from: d) { updates = v; save(d, "updates.json") } else { gotRequired = false }
        if let d = results.2, let v = try? JSONDecoder().decode([Plan].self, from: d) { plans = v; save(d, "plans.json") }
        if let d = results.3, let v = try? JSONDecoder().decode([Message].self, from: d) { messages = v; save(d, "messages.json") }
        if let d = results.4, let v = try? JSONDecoder().decode(ThemesFile.self, from: d) { themes = v; save(d, "themes.json") }

        rebuildSermons()
        if gotRequired {
            lastRefresh = Date()
            lastError = nil
        } else {
            lastError = hasContent ? nil : "We couldn't reach Hope Community Church. Check your internet connection and try again."
        }
    }

    // MARK: - Helpers

    func plan(_ id: String) -> Plan? { plans.first { $0.id == id } }

    var activeAnnouncements: [Announcement] {
        let today = DateUtil.todayISO()
        return (updates?.announcements ?? []).filter { a in
            guard let until = a.showUntil, !until.isEmpty else { return true }
            return String(until.prefix(10)) >= today
        }
    }

    private func download(_ name: String) async -> Data? {
        var request = URLRequest(url: AppConfig.contentURL.appendingPathComponent(name))
        request.cachePolicy = .reloadIgnoringLocalCacheData
        request.timeoutInterval = 20
        guard let (data, response) = try? await URLSession.shared.data(for: request),
              (response as? HTTPURLResponse)?.statusCode == 200 else { return nil }
        return data
    }

    private func save(_ data: Data, _ name: String) {
        try? data.write(to: cacheDir.appendingPathComponent(name), options: .atomic)
    }

    private func cached<T: Decodable>(_ name: String, as type: T.Type) -> T? {
        guard let data = try? Data(contentsOf: cacheDir.appendingPathComponent(name)) else { return nil }
        return try? JSONDecoder().decode(type, from: data)
    }

    private func loadFromDisk() {
        app = cached("app.json", as: AppInfo.self)
        updates = cached("updates.json", as: Updates.self)
        plans = cached("plans.json", as: [Plan].self) ?? []
        messages = cached("messages.json", as: [Message].self) ?? []
        themes = cached("themes.json", as: ThemesFile.self) ?? ThemesFile()
        rebuildSermons()
    }

    private func rebuildSermons() {
        sermons = SermonIndex(updates: updates, messages: messages, themes: themes)
    }
}
