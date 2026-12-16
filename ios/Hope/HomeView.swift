import SwiftUI

struct HomeView: View {
    @EnvironmentObject var store: ContentStore
    @EnvironmentObject var progress: PlanProgress
    @EnvironmentObject var router: Router

    var body: some View {
        let church = store.app?.church
        Page {
            hero(times: church?.serviceTimes ?? [])
            quickButtons.padding(.horizontal, 18).padding(.top, -18)
            announcements
            devotionalCard
            currentSeries
            infoGrid(church)
            FooterView()
        }
        .refreshable { await store.refresh() }
        .hopeRootBar(website: church?.website)
    }

    // MARK: Hero

    private func hero(times: [String]) -> some View {
        let short = times.map { $0.replacingOccurrences(of: ":00", with: "").replacingOccurrences(of: " AM", with: "") }
        return ZStack {
            Image("hero-worship").resizable().scaledToFill()
                .frame(height: 330).frame(maxWidth: .infinity).clipped()
            LinearGradient(colors: [.black.opacity(0.35), .black.opacity(0.55)], startPoint: .top, endPoint: .bottom)
            VStack(spacing: 6) {
                Text("WELCOME").font(.hope(56, .heavy)).foregroundStyle(.white.opacity(0.92)).tracking(1)
                Text("SUNDAY, TOGETHER").font(.hope(19, .bold)).tracking(1.2).foregroundStyle(.white)
                if !short.isEmpty {
                    Text("SERVICE TIMES | \(short.joined(separator: ", ")) AM").font(.hope(12.5)).tracking(1.4).foregroundStyle(.white)
                }
                VStack(spacing: 12) {
                    Button { router.go(.watch) } label: { pill("Watch a message", filled: true) }
                    Button { router.go(.devotionals) } label: { pill("Devotional", filled: false) }
                }
                .padding(.top, 14)
            }
            .padding(.bottom, 20)
        }
        .frame(height: 330)
    }

    private func pill(_ title: String, filled: Bool) -> some View {
        Text(title.uppercased()).font(.hope(14, .bold)).tracking(1.2).foregroundStyle(.white)
            .padding(.horizontal, 26).padding(.vertical, 13)
            .background(filled ? Color.hopeRed : Color.black.opacity(0.35), in: Capsule())
            .overlay(Capsule().stroke(.white.opacity(filled ? 0 : 0.85), lineWidth: 1.5))
    }

    // MARK: Quick buttons

    private var quickButtons: some View {
        HStack(spacing: 10) {
            quick("Sermons", "play.rectangle") { router.go(.watch) }
            quick("Devotional", "book") { router.go(.devotionals) }
            quick("Give", "heart") { router.go(.give) }
        }
    }

    private func quick(_ title: String, _ icon: String, action: @escaping () -> Void) -> some View {
        Button(action: action) {
            VStack(spacing: 10) {
                Image(systemName: icon).font(.system(size: 18, weight: .semibold)).foregroundStyle(Color.hopeRed)
                    .frame(width: 42, height: 42).background(Color.hopeRed.opacity(0.1), in: RoundedRectangle(cornerRadius: 12))
                Text(title).font(.hope(13, .semibold)).foregroundStyle(Color.slate)
            }
            .frame(maxWidth: .infinity).padding(.vertical, 16)
            .background(Color.white, in: RoundedRectangle(cornerRadius: 16, style: .continuous))
            .shadow(color: Color.slate.opacity(0.08), radius: 10, y: 4)
        }
        .buttonStyle(.plain)
    }

    // MARK: Announcements

    @ViewBuilder private var announcements: some View {
        let items = store.activeAnnouncements
        if !items.isEmpty {
            VStack(alignment: .leading, spacing: 12) {
                SectionHeader("What's Happening")
                ForEach(items, id: \.self) { a in
                    VStack(alignment: .leading, spacing: 6) {
                        Text(a.title ?? "").font(.hope(17, .bold)).foregroundStyle(Color.slate)
                        if let text = a.text { Text(text).font(.hope(15)).foregroundStyle(Color.slate).lineSpacing(3) }
                        if let url = a.link.flatMap(URL.init(string:)) {
                            Link("\(a.linkLabel ?? "Learn more") →", destination: url)
                                .font(.hope(14, .semibold)).foregroundStyle(Color.hopeBlue).padding(.top, 4)
                        }
                    }
                    .padding(18)
                    .frame(maxWidth: .infinity, alignment: .leading)
                    .background(Color.white)
                    .overlay(alignment: .leading) { Rectangle().fill(Color.hopeRed).frame(width: 4) }
                    .clipShape(RoundedRectangle(cornerRadius: 16, style: .continuous))
                    .shadow(color: Color.slate.opacity(0.07), radius: 10, y: 4)
                }
            }
            .padding(.horizontal, 18)
        }
    }

    // MARK: Devotional

    @ViewBuilder private var devotionalCard: some View {
        let inProgress = store.plans
            .map { ($0, progress.status($0)) }
            .filter { $0.1.started && !$0.1.finished }
            .max { $0.1.lastActive < $1.1.lastActive }
        if let ip = inProgress {
            let plan = ip.0, st = ip.1
            VStack(alignment: .leading, spacing: 12) {
                SectionHeader("Continue Your Plan", action: ("My plans", { router.go(.devotionals) }))
                NavigationLink(value: Route.planDay(plan.id, st.nextDay)) {
                    PlanCard(plan: plan, status: st)
                }
                .buttonStyle(.plain)
            }
            .padding(.horizontal, 18)
        } else if let featured = store.plans.first(where: { !progress.status($0).started }) {
            VStack(alignment: .leading, spacing: 12) {
                SectionHeader("Start a Devotional Plan", action: ("All plans", { router.go(.devotionals) }))
                NavigationLink(value: Route.plan(featured.id)) {
                    FeatureCard(image: AppConfig.resolve(featured.image), eyebrow: "\(featured.dayList.count)-day plan",
                                title: featured.name, icon: "chevron.right")
                }
                .buttonStyle(.plain)
            }
            .padding(.horizontal, 18)
        }
    }

    // MARK: Series

    @ViewBuilder private var currentSeries: some View {
        if let current = store.sermons.current {
            VStack(alignment: .leading, spacing: 12) {
                SectionHeader("Current Series", action: ("All messages", { router.go(.watch) }))
                Button { router.go(.watch, to: .series(current.title)) } label: {
                    FeatureCard(image: current.cover, eyebrow: "Now playing", title: current.title)
                }
                .buttonStyle(.plain)
            }
            .padding(.horizontal, 18)
        }
    }

    // MARK: Info

    private func infoGrid(_ church: AppInfo.Church?) -> some View {
        VStack(alignment: .leading, spacing: 12) {
            SectionHeader(church?.tagline ?? "Hope for Every Home")
            HStack(alignment: .top, spacing: 10) {
                info("Sundays", (church?.serviceTimes ?? []).joined(separator: " · "))
                info("Online", church?.onlineService ?? "")
            }
            if let maps = church?.mapsUrl.flatMap(URL.init(string:)) {
                Link(destination: maps) {
                    VStack(alignment: .leading, spacing: 4) {
                        Text("Location").font(.hope(15, .bold)).foregroundStyle(Color.slate)
                        Text(church?.address ?? "").font(.hope(14)).foregroundStyle(Color.slate)
                        Text("\(church?.addressNote ?? "") · Get directions →").font(.hope(12.5)).foregroundStyle(Color.muted)
                    }
                    .cardStyle()
                }
            }
        }
        .padding(.horizontal, 18)
    }

    private func info(_ title: String, _ text: String) -> some View {
        VStack(alignment: .leading, spacing: 4) {
            Text(title).font(.hope(15, .bold)).foregroundStyle(Color.slate)
            Text(text).font(.hope(14)).foregroundStyle(Color.slate)
        }
        .frame(maxHeight: .infinity, alignment: .topLeading)
        .cardStyle()
    }
}
