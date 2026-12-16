import Foundation

/// Devotional plan progress, saved on this phone only (no accounts).
/// Same shape the web app used: { planId: { started, done: { "1": date }, finished } }.
@MainActor
final class PlanProgress: ObservableObject {
    struct Entry: Codable, Equatable {
        var started: String
        var done: [String: String] = [:]
        var finished: String?
    }

    struct Status {
        let started: Bool
        let finished: Bool
        let finishedOn: String?
        let total: Int
        let doneCount: Int
        let done: [String: String]
        let lastActive: String
        let nextDay: Int
        var fraction: Double { total == 0 ? 0 : Double(doneCount) / Double(total) }
        func isDone(_ day: Int) -> Bool { done[String(day)] != nil }
    }

    @Published private(set) var all: [String: Entry] = [:]
    private let key = "hcc-plan-progress"

    init() {
        if let data = UserDefaults.standard.data(forKey: key),
           let decoded = try? JSONDecoder().decode([String: Entry].self, from: data) {
            all = decoded
        }
    }

    private func save() {
        if let data = try? JSONEncoder().encode(all) { UserDefaults.standard.set(data, forKey: key) }
    }

    func status(_ plan: Plan) -> Status {
        let entry = all[plan.id]
        let total = plan.dayList.count
        let done = entry?.done ?? [:]
        let doneCount = (1...max(total, 1)).filter { $0 <= total && done[String($0)] != nil }.count
        let firstOpen = (1...max(total, 1)).first { $0 <= total && done[String($0)] == nil }
        let lastActive = ([entry?.started].compactMap { $0 } + Array(done.values)).max() ?? ""
        return Status(started: entry != nil, finished: entry?.finished != nil, finishedOn: entry?.finished,
                      total: total, doneCount: doneCount, done: done, lastActive: lastActive,
                      nextDay: firstOpen ?? max(total, 1))
    }

    func start(_ plan: Plan) {
        all[plan.id] = Entry(started: DateUtil.todayISO())
        save()
    }

    func leave(_ plan: Plan) {
        all[plan.id] = nil
        save()
    }

    /// Marks a day done or not done. Returns true when that finishes the plan.
    @discardableResult
    func setDay(_ day: Int, of plan: Plan, done on: Bool) -> Bool {
        var entry = all[plan.id] ?? Entry(started: DateUtil.todayISO())
        if on { entry.done[String(day)] = DateUtil.todayISO() } else { entry.done[String(day)] = nil }
        let allDone = !plan.dayList.isEmpty && (1...plan.dayList.count).allSatisfy { entry.done[String($0)] != nil }
        let justFinished = allDone && entry.finished == nil
        entry.finished = allDone ? (entry.finished ?? DateUtil.todayISO()) : nil
        all[plan.id] = entry
        save()
        return justFinished
    }

    /// Days in a row (ending today or yesterday) with at least one plan day completed.
    var streak: Int {
        let days = Set(all.values.flatMap { $0.done.values })
        var date = Date()
        if !days.contains(DateUtil.iso(date)) { date = Calendar.current.date(byAdding: .day, value: -1, to: date)! }
        var n = 0
        while days.contains(DateUtil.iso(date)) {
            n += 1
            date = Calendar.current.date(byAdding: .day, value: -1, to: date)!
        }
        return n
    }

    var totalDaysRead: Int { all.values.reduce(0) { $0 + $1.done.count } }
    var plansFinished: Int { all.values.filter { $0.finished != nil }.count }
}
