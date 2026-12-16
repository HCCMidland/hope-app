import SwiftUI
import WebKit

/// Plays a YouTube video, playlist or live stream inside the app using YouTube's own
/// player (required by YouTube's terms). Taps on YouTube links inside the player open
/// the YouTube app or Safari.
struct YouTubePlayer: View {
    enum Source: Hashable {
        case video(String)
        case playlist(String)
        case live(channelId: String)

        var embedPath: String {
            switch self {
            case .video(let id): return "\(id)?playsinline=1&rel=0"
            case .playlist(let id): return "videoseries?list=\(id)&playsinline=1&rel=0"
            case .live(let channel): return "live_stream?channel=\(channel)&playsinline=1&autoplay=1"
            }
        }
    }

    let source: Source

    var body: some View {
        PlayerWebView(source: source)
            .aspectRatio(16 / 9, contentMode: .fit)
            .background(Color.black)
    }
}

private struct PlayerWebView: UIViewRepresentable {
    let source: YouTubePlayer.Source

    func makeCoordinator() -> Coordinator { Coordinator() }

    func makeUIView(context: Context) -> WKWebView {
        let config = WKWebViewConfiguration()
        config.allowsInlineMediaPlayback = true
        config.allowsPictureInPictureMediaPlayback = true
        config.mediaTypesRequiringUserActionForPlayback = []
        let web = WKWebView(frame: .zero, configuration: config)
        web.isOpaque = false
        web.backgroundColor = .black
        web.scrollView.isScrollEnabled = false
        web.navigationDelegate = context.coordinator
        web.uiDelegate = context.coordinator
        load(web)
        return web
    }

    func updateUIView(_ web: WKWebView, context: Context) {
        if context.coordinator.loaded != source { load(web) }
    }

    private func load(_ web: WKWebView) {
        (web.navigationDelegate as? Coordinator)?.loaded = source
        let src = "https://www.youtube-nocookie.com/embed/\(source.embedPath)"
        let html = """
        <!doctype html><html><head><meta name="viewport" content="width=device-width,initial-scale=1">
        <style>html,body{margin:0;height:100%;background:#000}iframe{position:fixed;inset:0;width:100%;height:100%;border:0}</style>
        </head><body><iframe src="\(src)" allow="autoplay; encrypted-media; picture-in-picture; fullscreen" allowfullscreen
        referrerpolicy="strict-origin-when-cross-origin"></iframe></body></html>
        """
        // YouTube's player needs to know which site embeds it, so the page is loaded "from" the church's site.
        web.loadHTMLString(html, baseURL: AppConfig.siteURL)
    }

    final class Coordinator: NSObject, WKNavigationDelegate, WKUIDelegate {
        var loaded: YouTubePlayer.Source?

        func webView(_ webView: WKWebView, decidePolicyFor action: WKNavigationAction,
                     decisionHandler: @escaping (WKNavigationActionPolicy) -> Void) {
            // The player inside the page loads normally.
            guard let frame = action.targetFrame, frame.isMainFrame, let url = action.request.url else {
                return decisionHandler(.allow)
            }
            // Our own wrapper page (loaded "from" the church's site) is allowed;
            // anything else that would replace it, like tapping the YouTube logo, opens outside the app.
            if url.scheme == "about" || url.host == AppConfig.siteURL.host {
                return decisionHandler(.allow)
            }
            UIApplication.shared.open(url)
            decisionHandler(.cancel)
        }

        func webView(_ webView: WKWebView, createWebViewWith configuration: WKWebViewConfiguration,
                     for action: WKNavigationAction, windowFeatures: WKWindowFeatures) -> WKWebView? {
            if let url = action.request.url { UIApplication.shared.open(url) }
            return nil
        }
    }
}
