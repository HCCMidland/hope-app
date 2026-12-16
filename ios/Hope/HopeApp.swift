import SwiftUI

/// The Hope Community Church app.
/// It shows the live web app (the same one at hopemidland.netlify.app), so content
/// published from the editor appears here without an App Store update.
@main
struct HopeApp: App {
    var body: some Scene {
        WindowGroup {
            ContentView()
        }
    }
}

enum AppConfig {
    /// The web app this iPhone app shows. Change it here if the church moves the app to its own domain.
    static let startURL = URL(string: "https://hopemidland.netlify.app/")!
    /// Pages on these hosts open inside the app; every other link opens in Safari.
    static let appHosts: Set<String> = ["hopemidland.netlify.app"]
    /// After the app has been in the background this long, reload so people see the latest content.
    static let refreshAfterBackground: TimeInterval = 30 * 60
}

struct ContentView: View {
    @StateObject private var model = WebModel()

    var body: some View {
        ZStack {
            Color("Slate").ignoresSafeArea()

            WebView(model: model)
                .ignoresSafeArea()
                .opacity(model.hasLoaded ? 1 : 0)

            if !model.hasLoaded && !model.failed {
                Image("LaunchLogo")
                    .resizable()
                    .scaledToFit()
                    .frame(width: 120, height: 120)
            }

            if model.failed {
                OfflineView { model.retry() }
            }
        }
        .animation(.easeOut(duration: 0.25), value: model.hasLoaded)
    }
}

struct OfflineView: View {
    let retry: () -> Void

    var body: some View {
        VStack(spacing: 16) {
            Image(systemName: "wifi.slash")
                .font(.system(size: 40, weight: .semibold))
            Text("You're offline")
                .font(.title2.bold())
            Text("Connect to the internet to see sermons, devotionals and what's happening at Hope.")
                .font(.body)
                .multilineTextAlignment(.center)
                .opacity(0.85)
            Button(action: retry) {
                Text("Try again")
                    .font(.headline)
                    .padding(.horizontal, 28)
                    .padding(.vertical, 12)
                    .background(Color.accentColor, in: Capsule())
            }
            .padding(.top, 8)
        }
        .foregroundStyle(.white)
        .padding(32)
    }
}
