import SwiftUI

// MARK: - Connect

struct ConnectView: View {
    @EnvironmentObject var store: ContentStore

    var body: some View {
        let app = store.app
        Page {
            PageHeader(eyebrow: "Get connected", title: "There's a place for you")
                .padding(.horizontal, 18).padding(.top, 18)

            VStack(alignment: .leading, spacing: 12) {
                SectionHeader("Next Steps")
                Text("Whether you've followed Jesus for 55 years or 5 minutes, everyone has a next step.")
                    .font(.hope(14)).foregroundStyle(Color.muted)
                ForEach(Array((app?.nextSteps ?? []).enumerated()), id: \.offset) { i, step in
                    linkCard(step.link) {
                        HStack(spacing: 14) {
                            Text("\(i + 1)").font(.hope(15, .bold)).foregroundStyle(.white)
                                .frame(width: 34, height: 34).background(Color.hopeRed, in: Circle())
                            VStack(alignment: .leading, spacing: 3) {
                                Text(step.name ?? "").font(.hope(16, .bold)).foregroundStyle(Color.slate)
                                Text(step.detail ?? "").font(.hope(13.5)).foregroundStyle(Color.muted).multilineTextAlignment(.leading)
                            }
                            Spacer(minLength: 0)
                            Image(systemName: "chevron.right").font(.system(size: 13, weight: .semibold)).foregroundStyle(Color.muted)
                        }
                    }
                }
            }
            .padding(.horizontal, 18)

            VStack(alignment: .leading, spacing: 12) {
                SectionHeader("Groups")
                Text("Life is better together. Find your people.").font(.hope(14)).foregroundStyle(Color.muted)
                ForEach(Array((app?.groups ?? []).enumerated()), id: \.offset) { _, g in
                    linkCard(g.link) {
                        VStack(alignment: .leading, spacing: 6) {
                            Text(g.when ?? "").font(.hope(11.5, .bold)).foregroundStyle(Color.hopeBlue)
                                .padding(.horizontal, 10).padding(.vertical, 4)
                                .background(Color.hopeBlue.opacity(0.1), in: Capsule())
                            Text(g.name ?? "").font(.hope(17, .bold)).foregroundStyle(Color.slate)
                            Text(g.detail ?? "").font(.hope(14)).foregroundStyle(Color.muted).multilineTextAlignment(.leading)
                            Text("Learn more →").font(.hope(13.5, .semibold)).foregroundStyle(Color.hopeRed).padding(.top, 2)
                        }
                    }
                }
            }
            .padding(.horizontal, 18)

            VStack(alignment: .leading, spacing: 12) {
                SectionHeader("Ministries")
                HStack(spacing: 12) {
                    NavigationLink(value: Route.kids) { tile("Hope Kids", "kids") }.buttonStyle(.plain)
                    if let url = URL(string: "https://hccmidland.com/students/") {
                        Link(destination: url) { tile("Students", "groups") }
                    }
                }
            }
            .padding(.horizontal, 18)

            ListCard {
                LinkRow(title: "Contact us", detail: "Questions or prayer requests", url: URL(string: "https://hccmidland.com/contact-us/"))
            }
            .padding(.horizontal, 18)

            FooterView()
        }
        .refreshable { await store.refresh() }
        .hopeRootBar(website: app?.church?.website)
    }

    @ViewBuilder private func linkCard<C: View>(_ link: String?, @ViewBuilder _ content: () -> C) -> some View {
        let card = content().cardStyle()
        if let url = link.flatMap(URL.init(string:)) { Link(destination: url) { card } } else { card }
    }

    private func tile(_ title: String, _ image: String) -> some View {
        ZStack(alignment: .bottomLeading) {
            Image(image).resizable().scaledToFill().frame(height: 130).frame(maxWidth: .infinity).clipped()
            LinearGradient(colors: [.clear, .black.opacity(0.65)], startPoint: .center, endPoint: .bottom)
            Text(title).font(.hope(17, .bold)).foregroundStyle(.white).padding(14)
        }
        .frame(height: 130)
        .clipShape(RoundedRectangle(cornerRadius: 16, style: .continuous))
    }
}

struct KidsView: View {
    var body: some View {
        Page {
            ZStack(alignment: .bottomLeading) {
                Image("kids").resizable().scaledToFill().frame(height: 240).frame(maxWidth: .infinity).clipped()
                LinearGradient(colors: [.clear, .black.opacity(0.7)], startPoint: .center, endPoint: .bottom)
                VStack(alignment: .leading, spacing: 4) {
                    Text("We love our kids").font(.hope(24, .bold))
                    Text("Infants through 6th grade, every service.").font(.hope(15))
                }
                .foregroundStyle(.white).padding(18)
            }
            .frame(height: 240)

            VStack(spacing: 14) {
                info("Your first visit", "Arrive about 20 minutes early. Look for the Hope Kids flag banners and the “Check-in Here” signs in the Kids Building (Building H). A volunteer will walk your child to their room, and you'll pick them up there after service.")
                info("Safety", "Every volunteer is background checked, and the kids' hallway is monitored by security personnel and cameras.")
                info("Mother's Room", "A private space for moms with infants, with the service streamed live. A Dream Team member can point you there.")
                ListCard {
                    LinkRow(title: "More about Hope Kids", url: URL(string: "https://hccmidland.com/hopekids/"))
                    Divider()
                    LinkRow(title: "Hope Mother's Day Out", detail: "Tue & Thu · 9 AM–2 PM · ages 2–4", url: URL(string: "https://hccmidland.com/hopemdo/"))
                    Divider()
                    LinkRow(title: "Hope Students (7th–12th)", detail: "Wednesdays at 7 PM", url: URL(string: "https://hccmidland.com/students/"))
                }
            }
            .padding(.horizontal, 18)
            FooterView()
        }
        .hopeNavBar("Hope Kids")
    }

    private func info(_ title: String, _ text: String) -> some View {
        VStack(alignment: .leading, spacing: 6) {
            Eyebrow(title)
            Text(text).font(.hope(15)).foregroundStyle(Color.slate).lineSpacing(3)
        }
        .cardStyle(padding: 18)
    }
}

// MARK: - Give

struct GiveView: View {
    @EnvironmentObject var store: ContentStore

    var body: some View {
        let g = store.app?.giving
        let online = g?.onlineUrl.flatMap(URL.init(string:))
        Page {
            VStack(spacing: 14) {
                Eyebrow("Your faith in action", color: .pink)
                Text("GIVE").font(.hope(40, .heavy)).foregroundStyle(.white)
                if let verse = g?.verse {
                    VStack(spacing: 6) {
                        Text("“\(verse)”").font(.hope(16).italic()).foregroundStyle(.white).multilineTextAlignment(.center)
                        Text((g?.verseRef ?? "").uppercased()).font(.hope(11.5, .bold)).tracking(1.4).foregroundStyle(Color.pink)
                    }
                }
                if let online {
                    Link(destination: online) {
                        Text("GIVE ONLINE").font(.hope(14, .bold)).tracking(1.2).foregroundStyle(.white)
                            .padding(.horizontal, 30).padding(.vertical, 13).background(Color.hopeRed, in: Capsule())
                    }
                    .padding(.top, 4)
                }
            }
            .padding(.horizontal, 24).padding(.vertical, 34)
            .frame(maxWidth: .infinity)
            .background(Color.slate)

            VStack(alignment: .leading, spacing: 12) {
                SectionHeader("Ways to Give")
                ListCard {
                    LinkRow(title: "Online", detail: "Secure giving through Church Center", url: online)
                    Divider()
                    LinkRow(title: "Text to give", detail: "Text any amount to \(g?.textNumber ?? "")",
                            url: g?.textNumberRaw.flatMap { URL(string: "sms:\($0)") })
                    Divider()
                    LinkRow(title: "On Sundays", detail: "Give during any of our services", url: nil)
                    Divider()
                    LinkRow(title: "By mail", detail: g?.mail, url: nil)
                }
            }
            .padding(.horizontal, 18)

            VStack(alignment: .leading, spacing: 10) {
                Eyebrow("Why do we give?")
                Text("You can't outgive God! Giving is a privilege and a pleasure, and it's always proportional to our trust in Him. Your generosity helps more people hear the hope of Jesus, find healing and grow in their faith.")
                    .font(.hope(15)).foregroundStyle(Color.slate).lineSpacing(3)
                (Text("What is tithing? ").font(.hope(15, .bold))
                 + Text("Giving the first 10% of your income to the Lord, as an act of gratitude and trust (Malachi 3:10).").font(.hope(15)))
                    .foregroundStyle(Color.slate).lineSpacing(3)
            }
            .cardStyle(padding: 18)
            .padding(.horizontal, 18)

            FooterView()
        }
        .hopeRootBar(website: store.app?.church?.website)
    }
}
