import Foundation
import XCTest
@testable import RerackCore

final class WorkspaceTests: XCTestCase {
    private func withStore(_ body: (Store) throws -> Void) throws {
        let root = FileManager.default.temporaryDirectory.appendingPathComponent(UUID().uuidString)
        let store = try Store(simulated: true, writing: true, base: root.path)
        defer { try? FileManager.default.removeItem(at: root) }
        try body(store)
    }

    private func apply(_ layout: Layout?, in store: Store) throws -> CommandResult {
        try Workspace.restore(store: store, name: "test", layout: layout, preview: false, json: false)
    }

    private func previewReopens(_ layout: Layout, in store: Store) throws -> [String] {
        let result = try Workspace.restore(store: store, name: "test", layout: layout, preview: true, json: true)
        XCTAssertEqual(result.code, 0, result.output)
        let json = try JSONSerialization.jsonObject(with: Data(result.output.utf8)) as? [String: Any]
        return try XCTUnwrap(json?["reopen"] as? [String])
    }

    func testAppOnlyReopenCanFinishWithoutAMovableWindow() throws {
        try withStore { store in
            let app = "demo.Slack"
            let desktop = Layout(screens: Demo.live.screens, windows: [], apps: [app])
            try store.saveActive(desktop)
            XCTAssertEqual(try previewReopens(desktop, in: store), [app])
            let result = try apply(desktop, in: store)
            XCTAssertEqual(result.code, 0, result.error)
            XCTAssertTrue(result.output.contains("1 reopened, 0 moved, 0 in place, 0 skipped"))
            XCTAssertEqual(try store.loadActive()?.windows, [])
            XCTAssertEqual(try store.loadActive()?.apps, [app])

            // The same running process cannot satisfy a slot that needs a real window.
            let window = try XCTUnwrap(Demo.live.windows.first { $0.bundle == app })
            let target = Layout(screens: desktop.screens, windows: [window], apps: [])
            let missing = try apply(target, in: store)
            XCTAssertEqual(missing.code, 3)
            XCTAssertTrue(missing.output.contains("0 reopened, 0 moved, 0 in place, 1 skipped"))
        }
    }

    func testRunningWindowlessAppDoesNotMaskFailedOrPendingLaunch() throws {
        try withStore { store in
            let app = "demo.Slack"
            let desktop = Layout(screens: Demo.live.screens, windows: [], apps: [app])
            try store.saveActive(desktop)
            for status in [LaunchRequest.Status.failed, .pending, .succeeded] {
                let request = LaunchRequest()
                if status != .pending { request.finish(success: status == .succeeded) }
                var requests = [String]()
                let result = try Workspace.restore(store: store, name: "test", layout: desktop,
                                                   preview: false, json: false) { bundle in
                    requests.append(bundle)
                    return request
                }
                XCTAssertEqual(requests, [app])
                if status == .succeeded {
                    XCTAssertEqual(result.code, 0)
                    XCTAssertTrue(result.output.contains("1 reopened, 0 moved, 0 in place, 0 skipped"))
                } else {
                    XCTAssertEqual(result.code, 3)
                    XCTAssertEqual(result.error, "Could not reopen \(app).")
                    XCTAssertTrue(result.output.contains("0 reopened, 0 moved, 0 in place, 1 skipped"))
                }
            }
        }
    }

    func testUnavailableAppIsNotReportedAsReopened() throws {
        try withStore { store in
            let target = Layout(screens: [], windows: [], apps: ["demo.Unavailable"])
            let result = try apply(target, in: store)
            XCTAssertEqual(result.code, 3)
            XCTAssertEqual(result.error, "Could not reopen demo.Unavailable.")
        }
    }

    func testMultipleMissingWindowsPlanOnlyOneAppLaunch() throws {
        try withStore { store in
            var desktop = Demo.live
            let terminal = desktop.windows.removeFirst()
            try store.saveActive(desktop)
            var second = terminal
            second.frame.origin.x += 400
            let target = Layout(screens: desktop.screens, windows: [terminal, second], apps: [])
            XCTAssertEqual(try previewReopens(target, in: store), [terminal.bundle])
            XCTAssertEqual(try store.loadActive()?.windows, desktop.windows)
            let result = try apply(target, in: store)
            XCTAssertEqual(result.code, 3)
            XCTAssertTrue(result.output.contains("1 reopened, 0 moved, 0 in place, 1 skipped"))
            XCTAssertEqual(try store.loadActive()?.windows.filter { $0.bundle == terminal.bundle }.count, 1)
        }
    }

    func testChromeCanReopenEachMissingWindow() throws {
        try withStore { store in
            var desktop = Demo.live
            let chrome = try XCTUnwrap(desktop.windows.first { $0.bundle == "demo.Chrome" })
            desktop.windows.removeAll { $0.bundle == chrome.bundle }
            try store.saveActive(desktop)
            var second = chrome
            second.frame.origin.x += 400
            let target = Layout(screens: desktop.screens, windows: [chrome, second], apps: [])
            XCTAssertEqual(try previewReopens(target, in: store), [chrome.bundle, chrome.bundle])
            let result = try apply(target, in: store)
            XCTAssertEqual(result.code, 0, result.error)
            XCTAssertTrue(result.output.contains("2 reopened"))
            XCTAssertEqual(try previewReopens(target, in: store), [])
        }
    }

    func testReopeningInPlacePreservesLastUndo() throws {
        try withStore { store in
            let code = try XCTUnwrap(Demo.layout("code"))
            XCTAssertEqual(try apply(code, in: store).code, 0)
            let history = try encodeJSON(store.loadJournal())
            let saved = try XCTUnwrap(store.loadActive())
            var desktop = saved
            desktop.windows.removeAll { $0.bundle == "demo.Chrome" }
            try store.saveActive(desktop)
            let result = try apply(saved, in: store)
            XCTAssertTrue(result.output.contains("1 reopened, 0 moved"))
            XCTAssertEqual(try encodeJSON(store.loadJournal()), history)
            XCTAssertEqual(try apply(nil, in: store).code, 0)
            XCTAssertEqual(try store.loadActive()?.windows.count, 5)
        }
    }

    func testUndoOfUnchangedJournalEntryIsComplete() throws {
        try withStore { store in
            let current = Demo.live
            try store.saveJournal(Journal(before: current, after: current, keys: []))
            XCTAssertEqual(try apply(nil, in: store).code, 0)
            XCTAssertThrowsError(try store.loadJournal())
            XCTAssertNil(try store.loadActive())
        }
    }

    func testAppOnlyAndMinimizedRestore() throws {
        try withStore { store in
            var current = Demo.live
            current.windows[0].minimized = true
            current.windows.removeAll { $0.bundle == "demo.Slack" }
            try store.saveActive(current)
            let saved = Layout(screens: current.screens, windows: [current.windows[0]], apps: ["demo.Slack"])
            let preview = try Workspace.restore(store: store, name: "desk", layout: saved, preview: true, json: true)
            XCTAssertTrue(preview.output.contains("demo.Slack"))
            XCTAssertEqual(try store.loadActive()?.windows, current.windows)
            XCTAssertEqual(try apply(saved, in: store).code, 0)
            XCTAssertEqual(try store.loadActive()?.windows[0].minimized, false)
            XCTAssertEqual(try apply(nil, in: store).code, 0)
            XCTAssertEqual(try store.loadActive()?.windows[0].minimized, true)
            XCTAssertEqual(try store.loadActive()?.windows.count, 5)
        }
    }

    func testGeometryOnlyLayoutUsesTheActiveDesktop() throws {
        var slot = Demo.live.windows[0]
        slot.space = ""
        let old = Layout(screens: Demo.live.screens, windows: [slot], apps: [], workspace: false)
        try old.validate()
        XCTAssertEqual(try Inventory.simulated(Demo.live).resolve(old).windows.first?.space, "demo")
        let missing = Inventory(desktops: [], screens: old.screens)
        XCTAssertThrowsError(try missing.resolve(old))
    }
}
