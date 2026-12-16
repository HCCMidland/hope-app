import SwiftUI

/// The Hope Community Church app.
/// Every screen is native; the content (sermons, devotional plans, announcements, themes)
/// comes from what staff publish in the editor, so it updates without an App Store release.
@main
struct HopeApp: App {
    @StateObject private var store = ContentStore()
    @StateObject private var progress = PlanProgress()
    @StateObject private var router = Router()
    @Environment(\.scenePhase) private var scenePhase

    init() {
        // Keep sermon thumbnails and series art on the phone so scrolling is smooth and offline works.
        URLCache.shared = URLCache(memoryCapacity: 50 * 1024 * 1024, diskCapacity: 300 * 1024 * 1024)
        let tab = UITabBarAppearance()
        tab.configureWithOpaqueBackground()
        tab.backgroundColor = .white
        UITabBar.appearance().standardAppearance = tab
        UITabBar.appearance().scrollEdgeAppearance = tab
    }

    var body: some Scene {
        WindowGroup {
            RootView()
                .environmentObject(store)
                .environmentObject(progress)
                .environmentObject(router)
                .tint(.hopeRed)
                .task { await store.refresh() }
                .onChange(of: scenePhase) { phase in
                    if phase == .active { Task { await store.refreshIfStale() } }
                }
        }
    }
}

struct RootView: View {
    @EnvironmentObject var store: ContentStore
    @EnvironmentObject var router: Router

    var body: some View {
        if store.hasContent {
            TabView(selection: $router.tab) {
                tab(.home, "Home", "house") { HomeView() }
                tab(.watch, "Watch", "play.rectangle") { WatchView() }
                tab(.devotionals, "Devotionals", "book") { DevotionalsView() }
                tab(.connect, "Connect", "person.2") { ConnectView() }
                tab(.give, "Give", "heart") { GiveView() }
            }
        } else {
            StartupView()
        }
    }

    private func tab<V: View>(_ id: AppTab, _ title: String, _ icon: String, @ViewBuilder content: () -> V) -> some View {
        NavigationStack(path: router.path(id)) {
            content().navigationDestination(for: Route.self) { RouteView(route: $0) }
        }
        .tabItem { Label(title, systemImage: icon) }
        .tag(id)
    }
}

/// Shown only on the very first launch, before any content has downloaded.
struct StartupView: View {
    @EnvironmentObject var store: ContentStore

    var body: some View {
        ZStack {
            Color.slate.ignoresSafeArea()
            VStack(spacing: 18) {
                Image("LaunchLogo").resizable().scaledToFit().frame(width: 120, height: 120)
                if let error = store.lastError, !store.isRefreshing {
                    Text(error).font(.hope(15)).foregroundStyle(.white.opacity(0.9))
                        .multilineTextAlignment(.center).padding(.horizontal, 32)
                    Button {
                        Task { await store.refresh() }
                    } label: {
                        Text("Try again").font(.hope(15, .bold)).foregroundStyle(.white)
                            .padding(.horizontal, 28).padding(.vertical, 12)
                            .background(Color.hopeRed, in: Capsule())
                    }
                } else {
                    ProgressView().tint(.white)
                }
            }
        }
    }
}
