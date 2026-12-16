import Foundation

// The content files the editor publishes to <site>/content/. Every field is optional so a
// missing or renamed field in the editor never stops the app from opening.

struct AppInfo: Codable {
    var church: Church?
    var youtube: YouTubeInfo?
    var giving: Giving?
    var groups: [Group]?
    var nextSteps: [NextStep]?

    struct Church: Codable {
        var name: String?
        var tagline: String?
        var address: String?
        var addressNote: String?
        var mapsUrl: String?
        var serviceTimes: [String]?
        var onlineService: String?
        var website: String?
        var facebook: String?
        var instagram: String?
        var youtube: String?
    }
    struct YouTubeInfo: Codable {
        var channelId: String?
        var liveUrl: String?
    }
    struct Giving: Codable {
        var onlineUrl: String?
        var textNumber: String?
        var textNumberRaw: String?
        var mail: String?
        var verse: String?
        var verseRef: String?
    }
    struct Group: Codable, Hashable {
        var name: String?
        var when: String?
        var detail: String?
        var link: String?
    }
    struct NextStep: Codable, Hashable {
        var name: String?
        var detail: String?
        var link: String?
    }
}

struct Updates: Codable {
    var announcements: [Announcement]?
    var currentSeries: Series?
    var series: [Series]?
}

struct Announcement: Codable, Hashable {
    var title: String?
    var text: String?
    var link: String?
    var linkLabel: String?
    var showUntil: String?
}

struct Series: Codable, Hashable {
    var title: String?
    var subtitle: String?
    var image: String?
    var playlistId: String?
    var titleMatch: String?
    var themes: [String]?
}

struct Plan: Codable, Hashable, Identifiable {
    var id: String
    var title: String?
    var subtitle: String?
    var image: String?
    var description: String?
    var author: String?
    var days: [PlanDay]?
    var closing: String?

    var dayList: [PlanDay] { days ?? [] }
    var name: String { title ?? "Devotional plan" }
}

struct PlanDay: Codable, Hashable {
    var title: String?
    var subtitle: String?
    var scriptureRef: String?
    var scripture: String?
    var truth: String?
    var body: String?
    var reflection: String?
    var action: String?
    var prayer: String?
}

struct Message: Codable, Hashable, Identifiable {
    var id: String
    var title: String?
    var ref: String?
    var date: String?
    var series: String?
    var speaker: String?
    var summary: String?
}

struct ThemesFile: Codable {
    var themes: [ThemeInfo]?
    var messages: [MessageThemes]?

    struct ThemeInfo: Codable, Hashable {
        var name: String?
        var description: String?
    }
    struct MessageThemes: Codable, Hashable {
        var video: String?
        var note: String?
        var themes: [String]?
    }
}
