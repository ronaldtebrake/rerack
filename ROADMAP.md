# Rerack roadmap

**After reconnecting a monitor, one command should put the workspace back and explain anything it couldn't restore.**

Our first user is someone who keeps different apps on different Mac desktops and moves between a desk and a laptop. Success means they can resume work without checking every Space for a lost window.

## What works today

Rerack saves accessible windows across existing desktops and displays. You can preview a restore, reopen missing apps, bring minimized windows back into view and undo verified moves. Chrome can open a blank replacement window. Its tabs remain private.

The saved screens must be connected. Rerack cannot recreate a deleted Space or force a window onto another Space. Windows from the same app are matched by desktop and geometry, so two browser windows can trade places without Rerack knowing which page is which.

## 1 · Prove recovery and prepare the Store submission

**Release test** — Save a desk with Terminal and an editor on Desktop 1, plus Slack and two side-by-side Chrome windows on Desktop 3. Use a laptop and an external display. Start the restore from Desktop 2.

1. Minimize Slack, close one Chrome window, move the editor and disconnect the display. Reconnect it with the original desktops available.
2. Preview the changes. Check that nothing moves and no app launches during preview.
3. Restore once. Check both screens, desktop membership, window sizes, Slack visibility, the replacement Chrome window and the return to Desktop 2.
4. Restore again. Check that no extra window opens and no correctly placed window moves.
5. Test undo independently after a move. Check that it leaves newly opened windows and subsequent manual changes alone.

Repeat with sleep and wake, a quit app, an unavailable display, a removed Space and denied permission. Record observed results by macOS version and display configuration. A visible, accurate explanation is the expected result for unsupported placements. Keep test notes local and use synthetic content for the walkthrough.

**Distribution** — Test the [local source install](README.md#install-the-raycast-extension) and build the same extension in a clean checkout of the Store repository. Confirm that `ray build` compiles and bundles the Swift helper. On a Mac without the CLI, verify that every action is available from the single **Rerack** command. Follow the [Store submission plan](docs/raycast-store.md) before opening a review PR.

## 2 · Make partial restores useful

| Priority | User problem | Acceptance test |
| --- | --- | --- |
| First | “It says one window was skipped. Which one?” | Preview and results group windows by display and desktop. Each skipped placement names the app, the known reason and one next step. Unknown reasons stay explicit. |
| Next | “I granted access. Don't rearrange everything again.” | Retry only unresolved windows. Recheck live state, leave completed or manually adjusted windows alone and open no duplicates. |
| Then | “Which of these two windows will move?” | Show app icons and rectangles on a simple display diagram. Flag indistinguishable windows for manual selection. Use no screenshots, titles or URLs. |

Start with clearer explanations for skipped windows so reviewers can see what happened during the Store demonstration. Run the same desk test after each change.

## 3 · Handle changing displays

When a saved display is unavailable, explain what is missing before moving anything. Offer **Restore Connected Displays** first. Then test a temporary mapping of missing windows to the laptop after an explicit preview. Neither operation should overwrite the saved desk arrangement. Reconnecting the original monitor must make the full snapshot usable again.

Next, suggest matching layouts when the user opens Rerack. Match physical display identities as well as display count. A home monitor and an office monitor may have the same resolution. Explore a Raycast hotkey for one named layout after the correct choice is predictable.

## How we'll decide

Run five observed setup and recovery trials with volunteers using their own desks. Record time to first saved layout, permission problems, manual corrections after restore, and extra windows after a repeat restore. The launch targets are at least four unaided first restores and zero duplicate windows. Rerack sends no usage data.

If setup dominates the failures, improve Window Access and the guidance for saving a first layout. If unexpected moves dominate, prioritize preview and retry. Consider automatic triggers only if people still ask for them after trying the on-demand flow.

## Boundaries

Share [one Swift core](raycast/swift/Sources/RerackCore/) between Raycast and the CLI. Keep the Raycast UI small and the project open source, locally compiled and offline. Leave session contents to the apps. Avoid a resident watcher, automatic desktop creation, a grid designer and cloud sync in the first release.

See the [comparison of seven alternatives](docs/competition.md) for the reasoning behind these priorities.
