import SwiftUI

// MARK: - Watch tab

struct WatchView: View {
    @EnvironmentObject var store: ContentStore
    @State private var showLive = false
    @State private var query = ""

    var body: some View {
        let idx = store.sermons
        Page {
            PageHeader(eyebrow: "Messages", title: "Watch & Listen")
                .padding(.horizontal, 18).padding(.top, 18)

            Picker("", selection: $showLive) {
                Text("Latest message").tag(false)
                Text("Live").tag(true)
            }
            .pickerStyle(.segmented)
            .padding(.horizontal, 18)

            Group {
                if showLive { LiveCard() } else { latestCard }
            }
            .padding(.horizontal, 18)

            if !query.trimmingCharacters(in: .whitespaces).isEmpty {
                searchResults(idx.search(query))
            } else {
                themeGrid(idx.themes)
                if let current = idx.current {
                    VStack(alignment: .leading, spacing: 12) {
                        SectionHeader("Current Series")
                        NavigationLink(value: Route.series(current.title)) {
                            FeatureCard(image: current.cover, eyebrow: current.info.subtitle ?? "Now playing", title: current.title)
                        }
                        .buttonStyle(.plain)
                    }
                    .padding(.horizontal, 18)
                }
                SeriesGrid(series: idx.pastSeries)
            }
            FooterView()
        }
        .searchable(text: $query, placement: .navigationBarDrawer(displayMode: .always), prompt: "Search messages or topics")
        .refreshable { await store.refresh() }
        .hopeRootBar(website: store.app?.church?.website)
    }

    @ViewBuilder private var latestCard: some View {
        if let channel = store.app?.youtube?.channelId {
            VStack(alignment: .leading, spacing: 0) {
                YouTubePlayer(source: .playlist(YouTube.uploadsPlaylist(channelId: channel)))
                VStack(alignment: .leading, spacing: 4) {
                    Text("Latest from Hope").font(.hope(17, .bold)).foregroundStyle(Color.slate)
                    Text("The newest message plays first").font(.hope(13.5)).foregroundStyle(Color.muted)
                }
                .padding(16)
            }
            .background(Color.white)
            .clipShape(RoundedRectangle(cornerRadius: 16, style: .continuous))
            .shadow(color: Color.slate.opacity(0.07), radius: 10, y: 4)
        }
    }

    private func themeGrid(_ themes: [SermonIndex.ThemeEntry]) -> some View {
        let accents: [Color] = [.hopeRed, .hopeBlue, .navy, .slate]
        return VStack(alignment: .leading, spacing: 12) {
            if !themes.isEmpty {
                SectionHeader("Browse by Theme")
                LazyVGrid(columns: [GridItem(.flexible(), spacing: 10), GridItem(.flexible(), spacing: 10)], spacing: 10) {
                    ForEach(Array(themes.enumerated()), id: \.element.id) { i, t in
                        NavigationLink(value: Route.theme(t.name)) {
                            VStack(alignment: .leading, spacing: 6) {
                                Text(t.name).font(.hope(14.5, .bold)).foregroundStyle(Color.slate)
                                    .multilineTextAlignment(.leading).fixedSize(horizontal: false, vertical: true)
                                Spacer(minLength: 0)
                                Text(t.messages.isEmpty ? "\(t.series.count) series" : "\(t.messages.count) message\(t.messages.count == 1 ? "" : "s")")
                                    .font(.hope(12, .semibold)).foregroundStyle(Color.muted)
                            }
                            .padding(14)
                            .frame(maxWidth: .infinity, minHeight: 80, alignment: .topLeading)
                            .background(Color.white)
                            .overlay(alignment: .leading) { Rectangle().fill(accents[i % accents.count]).frame(width: 4) }
                            .clipShape(RoundedRectangle(cornerRadius: 14, style: .continuous))
                            .shadow(color: Color.slate.opacity(0.07), radius: 8, y: 3)
                        }
                        .buttonStyle(.plain)
                    }
                }
            }
        }
        .padding(.horizontal, 18)
    }

    private func searchResults(_ r: (themes: [SermonIndex.ThemeEntry], messages: [SermonIndex.MessageEntry])) -> some View {
        VStack(alignment: .leading, spacing: 12) {
            ThemeChips(names: r.themes.map(\.name))
            if r.messages.isEmpty {
                VStack(spacing: 6) {
                    Text("No messages found").font(.hope(17, .bold)).foregroundStyle(Color.slate)
                    Text("Try another word, like \"anxiety\", \"marriage\" or \"John\".").font(.hope(14)).foregroundStyle(Color.muted)
                }
                .frame(maxWidth: .infinity).padding(.vertical, 30)
            } else {
                Text("\(r.messages.count) message\(r.messages.count == 1 ? "" : "s")").font(.hope(13)).foregroundStyle(Color.muted)
                MessageList(messages: Array(r.messages.prefix(60)))
            }
        }
        .padding(.horizontal, 18)
    }
}

struct SeriesGrid: View {
    let series: [SermonIndex.SeriesEntry]
    var title = "Past Series"

    var body: some View {
        if !series.isEmpty {
            VStack(alignment: .leading, spacing: 12) {
                SectionHeader(title)
                LazyVGrid(columns: [GridItem(.flexible(), spacing: 12), GridItem(.flexible(), spacing: 12)], spacing: 14) {
                    ForEach(series) { s in
                        NavigationLink(value: Route.series(s.title)) {
                            VStack(alignment: .leading, spacing: 6) {
                                RemoteImage(url: s.cover)
                                    .aspectRatio(16 / 9, contentMode: .fill)
                                    .frame(maxWidth: .infinity)
                                    .clipShape(RoundedRectangle(cornerRadius: 12, style: .continuous))
                                Text(s.title).font(.hope(13, .semibold)).foregroundStyle(Color.slate).lineLimit(2)
                            }
                        }
                        .buttonStyle(.plain)
                    }
                }
            }
            .padding(.horizontal, 18)
        }
    }
}

// MARK: - Live

struct LiveCard: View {
    @EnvironmentObject var store: ContentStore

    var body: some View {
        TimelineView(.periodic(from: .now, by: 30)) { context in
            let state = LiveSchedule.state(at: context.date)
            VStack(alignment: .leading, spacing: 0) {
                if state.isLive, let channel = store.app?.youtube?.channelId {
                    YouTubePlayer(source: .live(channelId: channel))
                    VStack(alignment: .leading, spacing: 8) {
                        Text("LIVE NOW").font(.hope(11, .bold)).tracking(1.4).foregroundStyle(.white)
                            .padding(.horizontal, 10).padding(.vertical, 4).background(Color.hopeRed, in: Capsule())
                        Text("Sunday Service").font(.hope(17, .bold)).foregroundStyle(Color.slate)
                        youtubeLink("Having trouble? Watch on YouTube →")
                    }
                    .padding(16)
                } else {
                    countdown(to: state.next, now: context.date)
                    VStack(alignment: .leading, spacing: 8) {
                        Text("Sundays at 10:00 AM").font(.hope(17, .bold)).foregroundStyle(Color.slate)
                        Text("Join us online from anywhere. The stream starts here when we go live.")
                            .font(.hope(14)).foregroundStyle(Color.muted)
                        if let url = store.app?.youtube?.liveUrl.flatMap(URL.init(string:)) {
                            Link(destination: url) {
                                Text("WATCH ON YOUTUBE").font(.hope(13, .bold)).tracking(1.2).foregroundStyle(.white)
                                    .padding(.horizontal, 20).padding(.vertical, 11).background(Color.hopeRed, in: Capsule())
                            }
                            .padding(.top, 4)
                        }
                    }
                    .padding(16)
                }
            }
            .background(Color.white)
            .clipShape(RoundedRectangle(cornerRadius: 16, style: .continuous))
            .shadow(color: Color.slate.opacity(0.07), radius: 10, y: 4)
        }
    }

    private func countdown(to next: Date, now: Date) -> some View {
        let left = max(0, Int(next.timeIntervalSince(now)))
        return ZStack {
            Image("sunday").resizable().scaledToFill().frame(height: 150).clipped()
            Color(red: 46 / 255, green: 55 / 255, blue: 58 / 255).opacity(0.82)
            VStack(spacing: 10) {
                Eyebrow("Next live stream", color: .pink)
                HStack(spacing: 28) {
                    unit(left / 86400, "days")
                    unit(left / 3600 % 24, "hours")
                    unit(left / 60 % 60, "min")
                }
            }
        }
        .frame(height: 150)
    }

    private func unit(_ n: Int, _ label: String) -> some View {
        VStack(spacing: 2) {
            Text("\(n)").font(.hope(30, .bold)).foregroundStyle(.white).monospacedDigit()
            Text(label.uppercased()).font(.hope(11)).tracking(1.5).foregroundStyle(.white.opacity(0.8))
        }
    }

    @ViewBuilder private func youtubeLink(_ title: String) -> some View {
        if let url = store.app?.youtube?.liveUrl.flatMap(URL.init(string:)) {
            Link(title, destination: url).font(.hope(14, .semibold)).foregroundStyle(Color.hopeBlue)
        }
    }
}

// MARK: - Theme

struct ThemeView: View {
    @EnvironmentObject var store: ContentStore
    let name: String

    var body: some View {
        Page {
            if let t = store.sermons.theme(name) {
                VStack(alignment: .leading, spacing: 6) {
                    Eyebrow("Theme")
                    Text(t.name).font(.hope(28, .bold)).foregroundStyle(Color.slate)
                    if let d = t.description, !d.isEmpty { Text(d).font(.hope(15)).foregroundStyle(Color.muted) }
                }
                .padding(.horizontal, 18).padding(.top, 18)

                if !t.series.isEmpty {
                    VStack(alignment: .leading, spacing: 12) {
                        SectionHeader("Series").padding(.horizontal, 18)
                        ScrollView(.horizontal, showsIndicators: false) {
                            HStack(spacing: 12) {
                                ForEach(t.series) { s in
                                    NavigationLink(value: Route.series(s.title)) {
                                        VStack(alignment: .leading, spacing: 6) {
                                            RemoteImage(url: s.cover).frame(width: 220, height: 124)
                                                .clipShape(RoundedRectangle(cornerRadius: 12, style: .continuous))
                                            Text(s.title).font(.hope(13, .semibold)).foregroundStyle(Color.slate)
                                        }
                                    }
                                    .buttonStyle(.plain)
                                }
                            }
                            .padding(.horizontal, 18)
                        }
                    }
                }
                if !t.messages.isEmpty {
                    VStack(alignment: .leading, spacing: 12) {
                        SectionHeader("\(t.messages.count) Message\(t.messages.count == 1 ? "" : "s")")
                        MessageList(messages: t.messages)
                    }
                    .padding(.horizontal, 18)
                }
            } else {
                Text("This theme isn't available anymore.").font(.hope(15)).foregroundStyle(Color.muted).padding(18)
            }
            FooterView()
        }
        .hopeNavBar("Theme")
    }
}

// MARK: - Message

struct MessageView: View {
    @EnvironmentObject var store: ContentStore
    let messageId: String

    var body: some View {
        let m = store.sermons.message(messageId)
        let series = m.flatMap { store.sermons.series(titled: $0.seriesTitle) }
        Page {
            VStack(alignment: .leading, spacing: 0) {
                YouTubePlayer(source: .video(messageId))
                if let m {
                    VStack(alignment: .leading, spacing: 10) {
                        Eyebrow([m.seriesTitle, m.dateText].filter { !$0.isEmpty }.joined(separator: " · "))
                        Text(m.title).font(.hope(24, .bold)).foregroundStyle(Color.slate)
                        let refs = Scripture.links(m.message.ref)
                        if (m.message.speaker ?? "").isEmpty == false || !refs.isEmpty {
                            HStack(spacing: 6) {
                                if let sp = m.message.speaker, !sp.isEmpty { Text(sp).foregroundStyle(Color.muted) }
                                ForEach(Array(refs.enumerated()), id: \.offset) { _, r in Link(r.0, destination: r.1).foregroundStyle(Color.hopeBlue) }
                            }
                            .font(.hope(14, .semibold))
                        }
                        if let s = m.message.summary, !s.isEmpty {
                            Text(s).font(.hope(15)).foregroundStyle(Color.slate).lineSpacing(4)
                        }
                        ThemeChips(names: m.themes)
                        Link("Watch on YouTube →", destination: YouTube.watchURL(m.id))
                            .font(.hope(14, .semibold)).foregroundStyle(Color.hopeBlue).padding(.top, 4)
                    }
                    .padding(18)
                }
            }
            if let series, let m {
                let more = series.messages.filter { $0.id != m.id }
                if !more.isEmpty {
                    VStack(alignment: .leading, spacing: 12) {
                        SectionHeader("More from \(series.title)")
                        MessageList(messages: more)
                    }
                    .padding(.horizontal, 18)
                }
            }
            FooterView()
        }
        .hopeNavBar(series?.title ?? "Message")
    }
}

// MARK: - Series

struct SeriesView: View {
    @EnvironmentObject var store: ContentStore
    let title: String

    var body: some View {
        let s = store.sermons.series(titled: title)
        Page {
            if let s {
                VStack(alignment: .leading, spacing: 0) {
                    if let list = s.playlist(channelId: store.app?.youtube?.channelId) {
                        YouTubePlayer(source: .playlist(list))
                    }
                    VStack(alignment: .leading, spacing: 8) {
                        if s.isCurrent { Eyebrow("Current series") }
                        Text(s.title).font(.hope(24, .bold)).foregroundStyle(Color.slate)
                        if let sub = s.info.subtitle, !sub.isEmpty { Text(sub).font(.hope(15)).foregroundStyle(Color.muted) }
                        ThemeChips(names: s.themes)
                        if let p = s.info.playlistId, !p.isEmpty {
                            Link("Open in YouTube →", destination: YouTube.playlistURL(p))
                                .font(.hope(14, .semibold)).foregroundStyle(Color.hopeBlue).padding(.top, 4)
                        }
                    }
                    .padding(18)
                }
                if !s.messages.isEmpty {
                    VStack(alignment: .leading, spacing: 12) {
                        SectionHeader("\(s.messages.count) Message\(s.messages.count == 1 ? "" : "s")")
                        MessageList(messages: s.messages)
                    }
                    .padding(.horizontal, 18)
                }
                SeriesGrid(series: store.sermons.pastSeries.filter { $0.id != s.id })
            }
            FooterView()
        }
        .hopeNavBar(title)
    }
}
