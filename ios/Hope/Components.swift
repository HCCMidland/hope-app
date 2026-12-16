import SwiftUI

// MARK: - Navigation

/// Every screen you can push onto a tab.
enum Route: Hashable {
    case plan(String)
    case planDay(String, Int)
    case theme(String)
    case message(String)
    case series(String)
    case kids
}

enum AppTab: Hashable { case home, watch, devotionals, connect, give }

/// Lets one tab send people to another (e.g. Home's "Watch a message").
@MainActor
final class Router: ObservableObject {
    @Published var tab: AppTab = .home
    @Published var paths: [AppTab: NavigationPath] = [:]

    func path(_ tab: AppTab) -> Binding<NavigationPath> {
        Binding(get: { self.paths[tab] ?? NavigationPath() }, set: { self.paths[tab] = $0 })
    }

    func go(_ tab: AppTab, to route: Route? = nil) {
        self.tab = tab
        if let route { paths[tab, default: NavigationPath()].append(route) }
    }
}

struct RouteView: View {
    let route: Route

    var body: some View {
        switch route {
        case .plan(let id): PlanView(planId: id)
        case .planDay(let id, let day): PlanDayView(planId: id, day: day)
        case .theme(let name): ThemeView(name: name)
        case .message(let id): MessageView(messageId: id)
        case .series(let title): SeriesView(title: title)
        case .kids: KidsView()
        }
    }
}

// MARK: - Screen chrome

extension View {
    /// The slate top bar used on every screen.
    func hopeNavBar(_ title: String? = nil) -> some View {
        self
            .navigationTitle(title ?? "")
            .navigationBarTitleDisplayMode(.inline)
            .toolbarBackground(Color.slate, for: .navigationBar)
            .toolbarBackground(.visible, for: .navigationBar)
            .toolbarColorScheme(.dark, for: .navigationBar)
    }

    /// The logo and website button on each tab's first screen.
    func hopeRootBar(website: String?) -> some View {
        self.hopeNavBar()
            .toolbar {
                ToolbarItem(placement: .principal) {
                    Image("logo-white").resizable().scaledToFit().frame(height: 28)
                        .accessibilityLabel("Hope Community Church")
                }
                if let site = website.flatMap(URL.init(string:)) {
                    ToolbarItem(placement: .navigationBarTrailing) {
                        Link(destination: site) { Image(systemName: "globe") }
                            .accessibilityLabel("Website")
                    }
                }
            }
    }

    func cardStyle(padding: CGFloat = 16) -> some View {
        self.padding(padding)
            .frame(maxWidth: .infinity, alignment: .leading)
            .background(Color.white, in: RoundedRectangle(cornerRadius: 16, style: .continuous))
            .shadow(color: Color.slate.opacity(0.07), radius: 10, y: 4)
    }
}

// MARK: - Text styles

struct Eyebrow: View {
    let text: String
    var color: Color = .hopeRed
    init(_ text: String, color: Color = .hopeRed) { self.text = text; self.color = color }
    var body: some View {
        Text(text.uppercased()).font(.hope(11.5, .bold)).tracking(1.6).foregroundStyle(color)
    }
}

struct SectionHeader: View {
    let title: String
    var action: (label: String, perform: () -> Void)?
    init(_ title: String, action: (label: String, perform: () -> Void)? = nil) { self.title = title; self.action = action }
    var body: some View {
        HStack(alignment: .firstTextBaseline) {
            Text(title.uppercased()).font(.hope(19, .bold)).foregroundStyle(Color.slate)
            Spacer()
            if let action {
                Button(action.label, action: action.perform).font(.hope(13, .semibold)).foregroundStyle(Color.hopeBlue)
            }
        }
    }
}

struct PageHeader: View {
    let eyebrow: String
    let title: String
    var subtitle: String?
    var body: some View {
        VStack(alignment: .leading, spacing: 6) {
            Eyebrow(eyebrow)
            Text(title).font(.hope(28, .heavy)).textCase(.uppercase).foregroundStyle(Color.slate)
            if let subtitle { Text(subtitle).font(.hope(15)).foregroundStyle(Color.muted) }
        }
        .frame(maxWidth: .infinity, alignment: .leading)
    }
}

/// A full-width list of cards inside a scroll view, on the cream background.
struct Page<Content: View>: View {
    @ViewBuilder var content: Content
    var body: some View {
        ScrollView {
            VStack(alignment: .leading, spacing: 26) { content }
                .padding(.bottom, 24)
        }
        .background(Color.cream.ignoresSafeArea())
    }
}

// MARK: - Images

/// An image from the church's site or YouTube, with a slate placeholder while it loads.
struct RemoteImage: View {
    let url: URL?
    var body: some View {
        AsyncImage(url: url, transaction: Transaction(animation: .easeOut(duration: 0.2))) { phase in
            switch phase {
            case .success(let image): image.resizable().scaledToFill()
            default: Rectangle().fill(Color.line)
            }
        }
        .clipped()
    }
}

/// A 16:9 cover with a dark gradient and title, like the series cards on the website.
struct FeatureCard: View {
    let image: URL?
    var localImage: String?
    let eyebrow: String
    let title: String
    var icon = "play.fill"

    var body: some View {
        ZStack(alignment: .bottomLeading) {
            Group {
                if let localImage { Image(localImage).resizable().scaledToFill() } else { RemoteImage(url: image) }
            }
            .frame(maxWidth: .infinity).aspectRatio(16 / 9, contentMode: .fit).clipped()
            LinearGradient(colors: [.clear, .black.opacity(0.7)], startPoint: .center, endPoint: .bottom)
            HStack(alignment: .bottom) {
                VStack(alignment: .leading, spacing: 2) {
                    Text(eyebrow.uppercased()).font(.hope(11, .bold)).tracking(1.4).foregroundStyle(.white.opacity(0.85))
                    Text(title).font(.hope(20, .bold)).foregroundStyle(.white).multilineTextAlignment(.leading)
                }
                Spacer()
                Image(systemName: icon).font(.system(size: 15, weight: .bold)).foregroundStyle(.white)
                    .frame(width: 42, height: 42).background(Color.hopeRed, in: Circle())
            }
            .padding(16)
        }
        .clipShape(RoundedRectangle(cornerRadius: 16, style: .continuous))
        .shadow(color: Color.slate.opacity(0.12), radius: 12, y: 6)
    }
}

// MARK: - Rows and chips

struct ProgressBar: View {
    let fraction: Double
    var track: Color = .line
    var body: some View {
        GeometryReader { geo in
            ZStack(alignment: .leading) {
                Capsule().fill(track)
                Capsule().fill(Color.hopeRed).frame(width: max(0, min(1, fraction)) * geo.size.width)
            }
        }
        .frame(height: 6)
        .animation(.easeOut(duration: 0.3), value: fraction)
    }
}

struct ThemeChips: View {
    let names: [String]
    var body: some View {
        if !names.isEmpty {
            FlowLayout(spacing: 8) {
                ForEach(names, id: \.self) { name in
                    NavigationLink(value: Route.theme(name)) {
                        Text(name).font(.hope(13, .semibold)).foregroundStyle(Color.slate)
                            .padding(.horizontal, 13).padding(.vertical, 7)
                            .background(Color.white, in: Capsule())
                            .overlay(Capsule().stroke(Color.line))
                    }
                }
            }
        }
    }
}

/// Wraps chips onto as many lines as they need.
struct FlowLayout: Layout {
    var spacing: CGFloat = 8
    func sizeThatFits(proposal: ProposedViewSize, subviews: Subviews, cache: inout ()) -> CGSize {
        let rows = arrange(width: proposal.width ?? .infinity, subviews: subviews)
        return CGSize(width: proposal.width ?? rows.map(\.width).max() ?? 0,
                      height: rows.map(\.height).reduce(0, +) + spacing * CGFloat(max(rows.count - 1, 0)))
    }
    func placeSubviews(in bounds: CGRect, proposal: ProposedViewSize, subviews: Subviews, cache: inout ()) {
        var y = bounds.minY
        for row in arrange(width: bounds.width, subviews: subviews) {
            var x = bounds.minX
            for i in row.indices {
                let size = subviews[i].sizeThatFits(.unspecified)
                subviews[i].place(at: CGPoint(x: x, y: y), proposal: ProposedViewSize(size))
                x += size.width + spacing
            }
            y += row.height + spacing
        }
    }
    private struct Row { var indices: [Int] = []; var width: CGFloat = 0; var height: CGFloat = 0 }
    private func arrange(width: CGFloat, subviews: Subviews) -> [Row] {
        var rows: [Row] = [Row()]
        for i in subviews.indices {
            let size = subviews[i].sizeThatFits(.unspecified)
            if !rows[rows.count - 1].indices.isEmpty && rows[rows.count - 1].width + spacing + size.width > width {
                rows.append(Row())
            }
            var r = rows[rows.count - 1]
            r.width += (r.indices.isEmpty ? 0 : spacing) + size.width
            r.height = max(r.height, size.height)
            r.indices.append(i)
            rows[rows.count - 1] = r
        }
        return rows.filter { !$0.indices.isEmpty }
    }
}

struct MessageRow: View {
    let message: SermonIndex.MessageEntry
    var body: some View {
        NavigationLink(value: Route.message(message.id)) {
            HStack(spacing: 12) {
                RemoteImage(url: YouTube.thumbnail(message.id))
                    .frame(width: 112, height: 63)
                    .clipShape(RoundedRectangle(cornerRadius: 8, style: .continuous))
                VStack(alignment: .leading, spacing: 3) {
                    Text(message.title).font(.hope(14, .semibold)).foregroundStyle(Color.slate)
                        .lineLimit(2).multilineTextAlignment(.leading)
                    Text([message.seriesTitle, message.dateText].filter { !$0.isEmpty }.joined(separator: " · "))
                        .font(.hope(12)).foregroundStyle(Color.muted)
                }
                Spacer(minLength: 0)
            }
            .padding(.horizontal, 12).padding(.vertical, 10)
            .contentShape(Rectangle())
        }
        .buttonStyle(.plain)
    }
}

struct MessageList: View {
    let messages: [SermonIndex.MessageEntry]
    var body: some View {
        if !messages.isEmpty {
            VStack(spacing: 0) {
                ForEach(Array(messages.enumerated()), id: \.element.id) { i, m in
                    MessageRow(message: m)
                    if i < messages.count - 1 { Divider().overlay(Color.line) }
                }
            }
            .background(Color.white, in: RoundedRectangle(cornerRadius: 16, style: .continuous))
            .shadow(color: Color.slate.opacity(0.07), radius: 10, y: 4)
        }
    }
}

/// A row in a white list card that opens a link.
struct LinkRow: View {
    let title: String
    var detail: String?
    let url: URL?
    var body: some View {
        let row = HStack(spacing: 14) {
            VStack(alignment: .leading, spacing: 3) {
                Text(title).font(.hope(15.5, .semibold)).foregroundStyle(Color.slate)
                if let detail { Text(detail).font(.hope(13)).foregroundStyle(Color.muted).multilineTextAlignment(.leading) }
            }
            Spacer()
            if url != nil { Image(systemName: "chevron.right").font(.system(size: 13, weight: .semibold)).foregroundStyle(Color.muted) }
        }
        .padding(.horizontal, 16).padding(.vertical, 15)
        .contentShape(Rectangle())

        if let url { Link(destination: url) { row } } else { row }
    }
}

struct ListCard<Content: View>: View {
    @ViewBuilder var content: Content
    var body: some View {
        VStack(spacing: 0) { content }
            .background(Color.white, in: RoundedRectangle(cornerRadius: 16, style: .continuous))
            .shadow(color: Color.slate.opacity(0.07), radius: 10, y: 4)
    }
}

// MARK: - Footer

struct FooterView: View {
    @EnvironmentObject var store: ContentStore
    var body: some View {
        let c = store.app?.church
        VStack(spacing: 14) {
            HStack(spacing: 14) {
                social(c?.facebook, "Facebook", "f.circle.fill")
                social(c?.instagram, "Instagram", "camera.circle.fill")
                social(c?.youtube, "YouTube", "play.circle.fill")
            }
            Text([c?.name, c?.address].compactMap { $0 }.joined(separator: " · "))
                .font(.hope(12.5)).foregroundStyle(Color.muted).multilineTextAlignment(.center)
        }
        .frame(maxWidth: .infinity)
        .padding(.horizontal, 24).padding(.top, 8)
    }

    @ViewBuilder private func social(_ link: String?, _ label: String, _ icon: String) -> some View {
        if let url = link.flatMap(URL.init(string:)) {
            Link(destination: url) {
                Image(systemName: icon).font(.system(size: 36)).foregroundStyle(Color.slate)
            }
            .accessibilityLabel(label)
        }
    }
}

/// A short message that slides up from the bottom, then goes away.
struct ToastModifier: ViewModifier {
    @Binding var message: String?
    func body(content: Content) -> some View {
        content.overlay(alignment: .bottom) {
            if let message {
                Text(message).font(.hope(14, .semibold)).foregroundStyle(.white)
                    .padding(.horizontal, 18).padding(.vertical, 10)
                    .background(Color.ink, in: Capsule())
                    .padding(.bottom, 16)
                    .transition(.move(edge: .bottom).combined(with: .opacity))
                    .task(id: message) {
                        try? await Task.sleep(nanoseconds: 2_600_000_000)
                        withAnimation { self.message = nil }
                    }
            }
        }
        .animation(.spring(response: 0.3, dampingFraction: 0.85), value: message)
    }
}

extension View {
    func toast(_ message: Binding<String?>) -> some View { modifier(ToastModifier(message: message)) }
}
