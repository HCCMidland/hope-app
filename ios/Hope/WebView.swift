import SwiftUI
import UIKit
import WebKit

/// Holds the app's single web view and its loading state.
@MainActor
final class WebModel: NSObject, ObservableObject {
    @Published var hasLoaded = false
    @Published var failed = false

    let webView: WKWebView
    private var backgroundedAt: Date?

    override init() {
        let config = WKWebViewConfiguration()
        config.allowsInlineMediaPlayback = true                 // sermons play in the page, not full screen
        config.mediaTypesRequiringUserActionForPlayback = []
        config.applicationNameForUserAgent = "HopeApp/1.0"      // lets the web app know it is inside the iPhone app
        config.websiteDataStore = .default()                    // keeps devotional progress between launches

        webView = WKWebView(frame: .zero, configuration: config)
        super.init()

        let slate = UIColor(named: "Slate") ?? .darkGray
        webView.isOpaque = false
        webView.backgroundColor = slate
        webView.underPageBackgroundColor = slate
        webView.scrollView.contentInsetAdjustmentBehavior = .never // the page handles the notch and home bar itself
        webView.allowsBackForwardNavigationGestures = true          // swipe from the left edge to go back
        webView.allowsLinkPreview = false
        webView.navigationDelegate = self
        webView.uiDelegate = self

        let refresh = UIRefreshControl()
        refresh.tintColor = .gray
        refresh.addTarget(self, action: #selector(pulledToRefresh(_:)), for: .valueChanged)
        webView.scrollView.refreshControl = refresh

        NotificationCenter.default.addObserver(self, selector: #selector(didEnterBackground),
                                               name: UIApplication.didEnterBackgroundNotification, object: nil)
        NotificationCenter.default.addObserver(self, selector: #selector(willEnterForeground),
                                               name: UIApplication.willEnterForegroundNotification, object: nil)

        load()
    }

    func load() {
        webView.load(URLRequest(url: AppConfig.startURL))
    }

    func retry() {
        failed = false
        if webView.url == nil { load() } else { webView.reload() }
    }

    @objc private func pulledToRefresh(_ sender: UIRefreshControl) {
        webView.reload()
    }

    @objc private func didEnterBackground() {
        backgroundedAt = Date()
    }

    @objc private func willEnterForeground() {
        guard let since = backgroundedAt else { return }
        backgroundedAt = nil
        if failed || Date().timeIntervalSince(since) > AppConfig.refreshAfterBackground {
            retry()
        }
    }

    fileprivate func isAppPage(_ url: URL) -> Bool {
        guard let host = url.host?.lowercased() else { return false }
        return AppConfig.appHosts.contains(host)
    }

    /// Opens a link outside the app: web pages in Safari, phone numbers in Phone, maps in Maps, and so on.
    fileprivate func openOutside(_ url: URL) {
        UIApplication.shared.open(url)
    }

    private func finishLoading(success: Bool) {
        webView.scrollView.refreshControl?.endRefreshing()
        if success {
            hasLoaded = true
            failed = false
        } else if !hasLoaded {
            failed = true
        }
    }
}

extension WebModel: WKNavigationDelegate {
    func webView(_ webView: WKWebView, decidePolicyFor navigationAction: WKNavigationAction,
                 decisionHandler: @escaping (WKNavigationActionPolicy) -> Void) {
        guard let url = navigationAction.request.url else { return decisionHandler(.cancel) }

        // Embedded content (YouTube players and the like) loads normally inside the page.
        let isMainFrame = navigationAction.targetFrame?.isMainFrame ?? false
        if !isMainFrame && navigationAction.targetFrame != nil {
            return decisionHandler(.allow)
        }

        let scheme = url.scheme?.lowercased() ?? ""
        if ["about", "blob", "data"].contains(scheme) || (["http", "https"].contains(scheme) && isAppPage(url)) {
            return decisionHandler(.allow)
        }

        // Giving, YouTube, Bible Gateway, maps, the church website, phone and email links.
        openOutside(url)
        decisionHandler(.cancel)
    }

    func webView(_ webView: WKWebView, didFinish navigation: WKNavigation!) {
        finishLoading(success: true)
    }

    func webView(_ webView: WKWebView, didFail navigation: WKNavigation!, withError error: Error) {
        if (error as NSError).code == NSURLErrorCancelled { return }
        finishLoading(success: false)
    }

    func webView(_ webView: WKWebView, didFailProvisionalNavigation navigation: WKNavigation!, withError error: Error) {
        if (error as NSError).code == NSURLErrorCancelled { return }
        finishLoading(success: false)
    }

    func webViewWebContentProcessDidTerminate(_ webView: WKWebView) {
        webView.reload()
    }
}

extension WebModel: WKUIDelegate {
    /// Links that ask for a new window (target="_blank").
    func webView(_ webView: WKWebView, createWebViewWith configuration: WKWebViewConfiguration,
                 for navigationAction: WKNavigationAction, windowFeatures: WKWindowFeatures) -> WKWebView? {
        if let url = navigationAction.request.url {
            if isAppPage(url) { webView.load(URLRequest(url: url)) } else { openOutside(url) }
        }
        return nil
    }

    func webView(_ webView: WKWebView, runJavaScriptAlertPanelWithMessage message: String,
                 initiatedByFrame frame: WKFrameInfo, completionHandler: @escaping () -> Void) {
        let alert = UIAlertController(title: nil, message: message, preferredStyle: .alert)
        alert.addAction(UIAlertAction(title: "OK", style: .default) { _ in completionHandler() })
        present(alert, orElse: completionHandler)
    }

    /// Used by "Leave plan" and "Start over" in the devotional plans.
    func webView(_ webView: WKWebView, runJavaScriptConfirmPanelWithMessage message: String,
                 initiatedByFrame frame: WKFrameInfo, completionHandler: @escaping (Bool) -> Void) {
        let alert = UIAlertController(title: nil, message: message, preferredStyle: .alert)
        alert.addAction(UIAlertAction(title: "Cancel", style: .cancel) { _ in completionHandler(false) })
        alert.addAction(UIAlertAction(title: "OK", style: .default) { _ in completionHandler(true) })
        present(alert, orElse: { completionHandler(false) })
    }

    private func present(_ alert: UIAlertController, orElse fallback: @escaping () -> Void) {
        guard let top = Self.topViewController() else { return fallback() }
        top.present(alert, animated: true)
    }

    private static func topViewController() -> UIViewController? {
        let window = UIApplication.shared.connectedScenes
            .compactMap { $0 as? UIWindowScene }
            .flatMap { $0.windows }
            .first { $0.isKeyWindow }
        var top = window?.rootViewController
        while let presented = top?.presentedViewController { top = presented }
        return top
    }
}

/// Puts the model's web view on screen.
struct WebView: UIViewRepresentable {
    let model: WebModel

    func makeUIView(context: Context) -> WKWebView { model.webView }
    func updateUIView(_ uiView: WKWebView, context: Context) {}
}
