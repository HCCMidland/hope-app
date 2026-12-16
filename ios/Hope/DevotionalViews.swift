import SwiftUI

// MARK: - Devotionals tab: My Plans / Find Plans / Completed

struct DevotionalsView: View {
    enum Tab: Hashable { case mine, find, completed }

    @EnvironmentObject var store: ContentStore
    @EnvironmentObject var progress: PlanProgress
    @State private var tab: Tab?
    @State private var query = ""

    var body: some View {
        let statuses = store.plans.map { ($0, progress.status($0)) }
        let mine = statuses.filter { $0.1.started && !$0.1.finished }.sorted { $0.1.lastActive > $1.1.lastActive }
        let done = statuses.filter { $0.1.finished }.sorted { ($0.1.finishedOn ?? "") > ($1.1.finishedOn ?? "") }
        let current = tab ?? (mine.isEmpty ? .find : .mine)

        Page {
            PageHeader(eyebrow: "Devotionals", title: "Devotional Plans",
                       subtitle: "A few minutes in God's Word each day, from the Hope team.")
                .padding(.horizontal, 18).padding(.top, 18)

            if progress.totalDaysRead > 0 { progressCard.padding(.horizontal, 18) }

            Picker("", selection: Binding(get: { current }, set: { tab = $0 })) {
                Text(mine.isEmpty ? "My Plans" : "My Plans (\(mine.count))").tag(Tab.mine)
                Text("Find Plans").tag(Tab.find)
                Text("Completed").tag(Tab.completed)
            }
            .pickerStyle(.segmented)
            .padding(.horizontal, 18)

            Group {
                switch current {
                case .mine: myPlans(mine)
                case .find: findPlans(statuses)
                case .completed: completed(done)
                }
            }
            .padding(.horizontal, 18)

            FooterView()
        }
        .refreshable { await store.refresh() }
        .hopeRootBar(website: store.app?.church?.website)
    }

    private var progressCard: some View {
        let streak = progress.streak
        return VStack(alignment: .leading, spacing: 6) {
            HStack(alignment: .top) {
                (Text("\(progress.totalDaysRead)").font(.hope(22, .bold))
                 + Text(" day\(progress.totalDaysRead == 1 ? "" : "s") read · ").font(.hope(15))
                 + Text("\(progress.plansFinished)").font(.hope(22, .bold))
                 + Text(" plan\(progress.plansFinished == 1 ? "" : "s") finished").font(.hope(15)))
                    .foregroundStyle(.white)
                Spacer()
                if streak > 0 {
                    Text("\(streak)-DAY STREAK").font(.hope(11, .bold)).tracking(1).foregroundStyle(.white)
                        .padding(.horizontal, 10).padding(.vertical, 5).background(Color.hopeRed, in: Capsule())
                }
            }
            Text("Your progress is saved on this phone.").font(.hope(12.5)).foregroundStyle(.white.opacity(0.75))
        }
        .padding(18)
        .background(Color.slate, in: RoundedRectangle(cornerRadius: 16, style: .continuous))
    }

    @ViewBuilder private func myPlans(_ mine: [(Plan, PlanProgress.Status)]) -> some View {
        if mine.isEmpty {
            EmptyCard(title: "You haven't started a plan yet",
                      text: "Pick a plan and read a little each day. We'll keep your place.",
                      button: ("Find a plan", { tab = .find }))
        } else {
            VStack(spacing: 12) {
                ForEach(mine.map { $0.0 }) { plan in
                    let st = progress.status(plan)
                    NavigationLink(value: Route.planDay(plan.id, st.nextDay)) { PlanCard(plan: plan, status: st) }
                        .buttonStyle(.plain)
                }
            }
        }
    }

    @ViewBuilder private func findPlans(_ all: [(Plan, PlanProgress.Status)]) -> some View {
        if store.plans.isEmpty {
            EmptyCard(title: "New plans are coming soon", text: "Check back soon for devotional plans from the Hope team.")
        } else {
            let words = query.lowercased().split(separator: " ").map(String.init)
            let shown = all.filter { plan, _ in
                let hay = ([plan.title, plan.subtitle, plan.description, plan.author].compactMap { $0 }
                           + plan.dayList.flatMap { [$0.title, $0.subtitle, $0.scriptureRef, $0.truth].compactMap { $0 } })
                    .joined(separator: " ").lowercased()
                return words.allSatisfy { hay.contains($0) }
            }
            VStack(alignment: .leading, spacing: 14) {
                HStack(spacing: 8) {
                    Image(systemName: "magnifyingglass").foregroundStyle(Color.muted)
                    TextField("Search plans", text: $query).font(.hope(15)).submitLabel(.search)
                }
                .padding(.horizontal, 16).padding(.vertical, 11)
                .background(Color.white, in: Capsule())
                .shadow(color: Color.slate.opacity(0.06), radius: 6, y: 2)

                if shown.isEmpty {
                    Text("No plans match \"\(query)\".").font(.hope(14)).foregroundStyle(Color.muted).padding(.vertical, 20)
                } else {
                    LazyVGrid(columns: [GridItem(.flexible(), spacing: 12), GridItem(.flexible(), spacing: 12)], spacing: 16) {
                        ForEach(shown.map { $0.0 }) { plan in
                            let st = progress.status(plan)
                            NavigationLink(value: Route.plan(plan.id)) { FindCard(plan: plan, status: st) }
                                .buttonStyle(.plain)
                        }
                    }
                }
            }
        }
    }

    @ViewBuilder private func completed(_ done: [(Plan, PlanProgress.Status)]) -> some View {
        if done.isEmpty {
            EmptyCard(title: "No finished plans yet", text: "When you finish a plan, it shows up here.")
        } else {
            ListCard {
                ForEach(Array(done.enumerated()), id: \.offset) { i, item in
                    NavigationLink(value: Route.plan(item.0.id)) {
                        HStack(spacing: 14) {
                            Image(systemName: "checkmark").font(.system(size: 13, weight: .heavy)).foregroundStyle(.white)
                                .frame(width: 28, height: 28).background(Color.hopeRed, in: Circle())
                            VStack(alignment: .leading, spacing: 3) {
                                Text(item.0.name).font(.hope(15.5, .semibold)).foregroundStyle(Color.slate)
                                Text("\(item.0.dayList.count) days · Finished \(DateUtil.long(item.1.finishedOn))")
                                    .font(.hope(13)).foregroundStyle(Color.muted)
                            }
                            Spacer()
                            Image(systemName: "chevron.right").font(.system(size: 13, weight: .semibold)).foregroundStyle(Color.muted)
                        }
                        .padding(.horizontal, 16).padding(.vertical, 14).contentShape(Rectangle())
                    }
                    .buttonStyle(.plain)
                    if i < done.count - 1 { Divider() }
                }
            }
        }
    }
}

struct EmptyCard: View {
    let title: String
    let text: String
    var button: (String, () -> Void)?
    var body: some View {
        VStack(spacing: 8) {
            Text(title).font(.hope(17, .bold)).foregroundStyle(Color.slate).multilineTextAlignment(.center)
            Text(text).font(.hope(14)).foregroundStyle(Color.muted).multilineTextAlignment(.center)
            if let button {
                Button(action: button.1) {
                    Text(button.0.uppercased()).font(.hope(13, .bold)).tracking(1.2).foregroundStyle(.white)
                        .padding(.horizontal, 22).padding(.vertical, 11).background(Color.hopeRed, in: Capsule())
                }
                .padding(.top, 8)
            }
        }
        .frame(maxWidth: .infinity).padding(.vertical, 28).padding(.horizontal, 20)
        .background(Color.white, in: RoundedRectangle(cornerRadius: 16, style: .continuous))
    }
}

/// A plan's cover image, or its title on slate when it has none.
struct PlanCover: View {
    let plan: Plan
    var body: some View {
        if let url = AppConfig.resolve(plan.image) {
            RemoteImage(url: url)
        } else {
            ZStack {
                LinearGradient(colors: [.slate, .slateDeep], startPoint: .topLeading, endPoint: .bottomTrailing)
                Text(plan.name.uppercased()).font(.hope(15, .heavy)).tracking(1).foregroundStyle(.white)
                    .multilineTextAlignment(.center).padding(10)
            }
        }
    }
}

/// "Continue" card: cover on the left, day and progress on the right.
struct PlanCard: View {
    let plan: Plan
    let status: PlanProgress.Status
    var body: some View {
        HStack(spacing: 0) {
            PlanCover(plan: plan).frame(width: 130).frame(maxHeight: .infinity).clipped()
            VStack(alignment: .leading, spacing: 6) {
                Text("DAY \(status.nextDay) OF \(status.total)").font(.hope(11, .bold)).tracking(1.4).foregroundStyle(Color.pink)
                Text(plan.name).font(.hope(17, .bold)).foregroundStyle(.white).lineLimit(2)
                if let day = plan.dayList[safe: status.nextDay - 1], let t = day.title {
                    Text(t).font(.hope(13)).foregroundStyle(.white.opacity(0.8)).lineLimit(1)
                }
                ProgressBar(fraction: status.fraction, track: .white.opacity(0.2)).padding(.vertical, 2)
                Text("CONTINUE →").font(.hope(12, .bold)).tracking(1.2).foregroundStyle(.white)
            }
            .padding(16)
            .frame(maxWidth: .infinity, alignment: .leading)
        }
        .frame(minHeight: 132)
        .background(Color.slate)
        .clipShape(RoundedRectangle(cornerRadius: 16, style: .continuous))
        .shadow(color: Color.slate.opacity(0.15), radius: 12, y: 6)
    }
}

struct FindCard: View {
    let plan: Plan
    let status: PlanProgress.Status
    var body: some View {
        VStack(alignment: .leading, spacing: 6) {
            PlanCover(plan: plan)
                .aspectRatio(16 / 9, contentMode: .fill)
                .frame(maxWidth: .infinity)
                .clipShape(RoundedRectangle(cornerRadius: 12, style: .continuous))
                .overlay(alignment: .topLeading) {
                    if status.finished { badge("✓ Completed", .hopeRed) } else if status.started { badge("In progress", .white) }
                }
            Text(plan.name).font(.hope(15, .bold)).foregroundStyle(Color.slate).lineLimit(2)
            Text(["\(plan.dayList.count) days", plan.subtitle].compactMap { $0 }.joined(separator: " · "))
                .font(.hope(12)).foregroundStyle(Color.muted).lineLimit(2)
        }
    }
    private func badge(_ text: String, _ bg: Color) -> some View {
        Text(text.uppercased()).font(.hope(10, .bold)).tracking(1)
            .foregroundStyle(bg == .white ? Color.slate : .white)
            .padding(.horizontal, 9).padding(.vertical, 4).background(bg, in: Capsule()).padding(8)
    }
}

extension Array {
    subscript(safe i: Int) -> Element? { indices.contains(i) ? self[i] : nil }
}

// MARK: - Plan overview

struct PlanView: View {
    @EnvironmentObject var store: ContentStore
    @EnvironmentObject var progress: PlanProgress
    @Environment(\.dismiss) private var dismiss
    let planId: String
    @State private var confirmLeave = false
    @State private var confirmRestart = false
    @State private var path: Route?

    var body: some View {
        Group {
            if let plan = store.plan(planId) {
                content(plan, progress.status(plan))
            } else {
                Page { EmptyCard(title: "This plan isn't available", text: "It may have been removed. Find another plan in Devotionals.").padding(18) }
            }
        }
        .hopeNavBar("Devotional Plan")
    }

    private func content(_ plan: Plan, _ st: PlanProgress.Status) -> some View {
        Page {
            PlanCover(plan: plan).aspectRatio(16 / 9, contentMode: .fill).frame(maxWidth: .infinity).clipped()

            VStack(alignment: .leading, spacing: 14) {
                Eyebrow(["\(plan.dayList.count) days", plan.author].compactMap { $0 }.joined(separator: " · "))
                Text(plan.name).font(.hope(28, .bold)).foregroundStyle(Color.slate)
                if let sub = plan.subtitle, !sub.isEmpty { Text(sub).font(.hope(16)).foregroundStyle(Color.muted) }

                if st.finished {
                    VStack(alignment: .leading, spacing: 10) {
                        HStack(spacing: 10) {
                            Image(systemName: "checkmark").font(.system(size: 13, weight: .heavy)).foregroundStyle(.white)
                                .frame(width: 28, height: 28).background(Color.hopeRed, in: Circle())
                            VStack(alignment: .leading) {
                                Text("Plan completed").font(.hope(16, .bold)).foregroundStyle(.white)
                                Text("Finished \(DateUtil.long(st.finishedOn))").font(.hope(13)).foregroundStyle(.white.opacity(0.8))
                            }
                        }
                        if let closing = plan.closing, !closing.isEmpty { RichText(text: closing, color: .white) }
                    }
                    .padding(18).frame(maxWidth: .infinity, alignment: .leading)
                    .background(Color.slate, in: RoundedRectangle(cornerRadius: 16, style: .continuous))
                    Button { confirmRestart = true } label: { outlineButton("Start over") }
                } else if st.started {
                    ProgressBar(fraction: st.fraction)
                    Text("\(st.doneCount) of \(st.total) days completed").font(.hope(13)).foregroundStyle(Color.muted)
                    NavigationLink(value: Route.planDay(plan.id, st.nextDay)) { redButton("Continue · Day \(st.nextDay)") }
                } else {
                    Button {
                        progress.start(plan)
                        path = .planDay(plan.id, 1)
                    } label: { redButton("Start plan") }
                }

                ForEach(TextBlock.paragraphs(plan.description), id: \.self) { p in
                    Text(p).font(.hope(16)).foregroundStyle(Color.slate).lineSpacing(5)
                }
            }
            .padding(.horizontal, 18)

            VStack(alignment: .leading, spacing: 12) {
                SectionHeader("Days")
                ListCard {
                    ForEach(Array(plan.dayList.enumerated()), id: \.offset) { i, day in
                        NavigationLink(value: Route.planDay(plan.id, i + 1)) {
                            HStack(spacing: 14) {
                                ZStack {
                                    Circle().stroke(st.isDone(i + 1) ? Color.hopeRed : Color.line, lineWidth: 2)
                                    if st.isDone(i + 1) {
                                        Circle().fill(Color.hopeRed)
                                        Image(systemName: "checkmark").font(.system(size: 11, weight: .heavy)).foregroundStyle(.white)
                                    }
                                }
                                .frame(width: 26, height: 26)
                                VStack(alignment: .leading, spacing: 2) {
                                    Text("DAY \(i + 1)").font(.hope(11, .bold)).tracking(1.2).foregroundStyle(Color.hopeRed)
                                    Text(day.title ?? "").font(.hope(15.5, .semibold)).foregroundStyle(Color.slate)
                                    if let ref = day.scriptureRef, !ref.isEmpty {
                                        Text(ref).font(.hope(12.5)).foregroundStyle(Color.muted).lineLimit(1)
                                    }
                                }
                                Spacer()
                                Image(systemName: "chevron.right").font(.system(size: 13, weight: .semibold)).foregroundStyle(Color.muted)
                            }
                            .padding(.horizontal, 16).padding(.vertical, 13).contentShape(Rectangle())
                        }
                        .buttonStyle(.plain)
                        if i < plan.dayList.count - 1 { Divider() }
                    }
                }
            }
            .padding(.horizontal, 18)

            VStack(spacing: 12) {
                ShareLink(item: AppConfig.siteURL,
                          subject: Text(plan.name),
                          message: Text("\(plan.name): a \(plan.dayList.count)-day devotional plan from Hope Community Church. Get the Hope app:")) {
                    outlineButton("Share plan")
                }
                if st.started && !st.finished {
                    Button("Leave plan", role: .destructive) { confirmLeave = true }
                        .font(.hope(14, .semibold))
                }
            }
            .padding(.horizontal, 18)

            FooterView()
        }
        .navigationDestination(isPresented: Binding(get: { path != nil }, set: { if !$0 { path = nil } })) {
            if let path { RouteView(route: path) }
        }
        .confirmationDialog("Leave this plan? Your progress in it will be cleared.", isPresented: $confirmLeave, titleVisibility: .visible) {
            Button("Leave plan", role: .destructive) { progress.leave(plan) }
        }
        .confirmationDialog("Start this plan over? Your checkmarks for this plan will be cleared.", isPresented: $confirmRestart, titleVisibility: .visible) {
            Button("Start over", role: .destructive) {
                progress.start(plan)
                path = .planDay(plan.id, 1)
            }
        }
    }

    private func redButton(_ title: String) -> some View {
        Text(title.uppercased()).font(.hope(14, .bold)).tracking(1.2).foregroundStyle(.white)
            .frame(maxWidth: .infinity).padding(.vertical, 15).background(Color.hopeRed, in: Capsule())
    }
    private func outlineButton(_ title: String) -> some View {
        Text(title.uppercased()).font(.hope(14, .bold)).tracking(1.2).foregroundStyle(Color.slate)
            .frame(maxWidth: .infinity).padding(.vertical, 14)
            .overlay(Capsule().stroke(Color.slate, lineWidth: 1.5))
    }
}

// MARK: - One day

struct PlanDayView: View {
    @EnvironmentObject var store: ContentStore
    @EnvironmentObject var progress: PlanProgress
    @Environment(\.dismiss) private var dismiss
    let planId: String
    let day: Int
    @State private var toastText: String?

    var body: some View {
        Group {
            if let plan = store.plan(planId), let d = plan.dayList[safe: day - 1] {
                reader(plan, d, progress.status(plan))
            } else {
                Page { EmptyCard(title: "This day isn't available", text: "The plan may have changed.").padding(18) }
            }
        }
        .hopeNavBar(store.plan(planId)?.name ?? "")
        .toast($toastText)
    }

    private func reader(_ plan: Plan, _ d: PlanDay, _ st: PlanProgress.Status) -> some View {
        let done = st.isDone(day)
        return Page {
            VStack(alignment: .leading, spacing: 16) {
                VStack(alignment: .leading, spacing: 8) {
                    Text("DAY \(day) OF \(plan.dayList.count) · \(plan.name.uppercased())")
                        .font(.hope(11.5, .semibold)).tracking(1.4).foregroundStyle(Color.muted)
                    ProgressBar(fraction: st.fraction)
                }
                VStack(alignment: .leading, spacing: 4) {
                    Text(d.title ?? "").font(.hope(28, .bold)).foregroundStyle(Color.ink)
                    if let sub = d.subtitle, !sub.isEmpty { Text(sub).font(.hope(17, .semibold)).foregroundStyle(Color.slate) }
                }

                let refs = Scripture.links(d.scriptureRef)
                if !refs.isEmpty {
                    VStack(alignment: .leading, spacing: 4) {
                        Eyebrow("Scripture reading")
                        FlowLayout(spacing: 10) {
                            ForEach(Array(refs.enumerated()), id: \.offset) { _, r in
                                Link(r.0, destination: r.1).font(.hope(14.5, .semibold)).foregroundStyle(Color.hopeBlue)
                            }
                        }
                    }
                    .padding(14).frame(maxWidth: .infinity, alignment: .leading)
                    .background(Color.white, in: RoundedRectangle(cornerRadius: 12, style: .continuous))
                }

                if let verse = d.scripture, !verse.isEmpty {
                    darkCard {
                        Text("“\(verse)”").font(.hope(17).italic()).foregroundStyle(.white)
                        if let r = d.scriptureRef { Eyebrow(r, color: .pink) }
                    }
                }
                if let truth = d.truth, !truth.isEmpty {
                    darkCard {
                        Eyebrow("Today's Truth", color: .pink)
                        Text(truth).font(.hope(18, .semibold)).foregroundStyle(.white)
                    }
                }

                ForEach(TextBlock.paragraphs(d.body), id: \.self) { p in
                    Text(p).font(.hope(17)).foregroundStyle(Color.ink).lineSpacing(6)
                }

                box("Reflect and Respond", d.reflection)
                box("Today's Action", d.action, tint: Color(hex: 0xfff6f6))
                box("Prayer", d.prayer)

                if day == plan.dayList.count, let closing = plan.closing, !closing.isEmpty {
                    VStack(alignment: .leading, spacing: 8) {
                        Eyebrow("Closing", color: .pink)
                        RichText(text: closing, color: .white)
                    }
                    .padding(18).frame(maxWidth: .infinity, alignment: .leading)
                    .background(Color.slate, in: RoundedRectangle(cornerRadius: 16, style: .continuous))
                }

                Button { toggle(plan) } label: {
                    HStack(spacing: 12) {
                        ZStack {
                            Circle().stroke(.white, lineWidth: 2)
                            if done { Circle().fill(.white); Image(systemName: "checkmark").font(.system(size: 12, weight: .heavy)).foregroundStyle(Color.hopeRed) }
                        }
                        .frame(width: 24, height: 24)
                        Text(done ? "DAY \(day) COMPLETED" : "COMPLETE DAY \(day)").font(.hope(15, .bold)).tracking(1.2)
                    }
                    .foregroundStyle(.white)
                    .frame(maxWidth: .infinity).padding(.vertical, 17)
                    .background(done ? Color.slate : Color.hopeRed, in: RoundedRectangle(cornerRadius: 16, style: .continuous))
                }
                .buttonStyle(.plain)
                .sensoryFeedbackIfAvailable(done)

                HStack {
                    if day > 1 {
                        NavigationLink(value: Route.planDay(plan.id, day - 1)) { Text("← Day \(day - 1)") }
                    }
                    Spacer()
                    if day < plan.dayList.count {
                        NavigationLink(value: Route.planDay(plan.id, day + 1)) { Text("Day \(day + 1) →") }
                    } else {
                        NavigationLink(value: Route.plan(plan.id)) { Text("Plan overview →") }
                    }
                }
                .font(.hope(14, .semibold)).foregroundStyle(Color.hopeBlue)
            }
            .padding(.horizontal, 18).padding(.top, 18)
            FooterView()
        }
    }

    private func toggle(_ plan: Plan) {
        let on = !progress.status(plan).isDone(day)
        let finished = progress.setDay(day, of: plan, done: on)
        guard on else { return }
        let st = progress.status(plan)
        if finished {
            toastText = "You finished \(plan.name)! Well done."
        } else {
            let s = progress.streak
            toastText = "Day \(day) done · \(st.doneCount) of \(st.total)" + (s > 1 ? " · \(s)-day streak" : "")
        }
    }

    private func darkCard<C: View>(@ViewBuilder _ content: () -> C) -> some View {
        VStack(alignment: .leading, spacing: 8, content: content)
            .padding(18).frame(maxWidth: .infinity, alignment: .leading)
            .background(Color.slate, in: RoundedRectangle(cornerRadius: 16, style: .continuous))
    }

    @ViewBuilder private func box(_ title: String, _ text: String?, tint: Color = .white) -> some View {
        if let text, !text.isEmpty {
            VStack(alignment: .leading, spacing: 8) {
                Eyebrow(title)
                RichText(text: text, color: .ink)
            }
            .padding(16).frame(maxWidth: .infinity, alignment: .leading)
            .background(tint)
            .overlay(alignment: .leading) { Rectangle().fill(Color.hopeRed).frame(width: 4) }
            .clipShape(RoundedRectangle(cornerRadius: 14, style: .continuous))
        }
    }
}

/// Paragraphs and numbered/bulleted lists.
struct RichText: View {
    let text: String
    var color: Color = .ink
    var body: some View {
        VStack(alignment: .leading, spacing: 10) {
            ForEach(Array(TextBlock.parse(text).enumerated()), id: \.offset) { _, block in
                switch block {
                case .paragraph(let p):
                    Text(p).font(.hope(15.5)).foregroundStyle(color).lineSpacing(4)
                case .list(let ordered, let items):
                    VStack(alignment: .leading, spacing: 8) {
                        ForEach(Array(items.enumerated()), id: \.offset) { i, item in
                            HStack(alignment: .firstTextBaseline, spacing: 8) {
                                Text(ordered ? "\(i + 1)." : "•").font(.hope(15.5, .semibold)).foregroundStyle(color)
                                    .frame(minWidth: 16, alignment: .trailing)
                                Text(item).font(.hope(15.5)).foregroundStyle(color).lineSpacing(4)
                            }
                        }
                    }
                }
            }
        }
    }
}

extension View {
    /// A light tap when a day is completed (iOS 17 and later).
    @ViewBuilder func sensoryFeedbackIfAvailable(_ value: Bool) -> some View {
        if #available(iOS 17.0, *) { self.sensoryFeedback(.success, trigger: value) { _, new in new } } else { self }
    }
}
