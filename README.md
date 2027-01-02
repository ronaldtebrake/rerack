# Rerack

**Your windows, back in place.** Save your Mac workspace across desktops and displays. When unplugging a monitor leaves all your windows piled on one screen, reconnect it and restore your layout from Raycast or the terminal.

<picture>
  <source media="(prefers-reduced-motion: reduce)" srcset="docs/rerack-still.webp">
  <img src="docs/rerack.webp" alt="After a monitor reconnects, choosing Studio in Rerack returns the editor and browser to the monitor and restores the layout on a second desktop.">
</picture>

Open source. Compiled on your Mac. No account, telemetry or network requests from Rerack.

[Product video (24 seconds, MP4)](docs/rerack.mp4?raw=true) · [Roadmap](ROADMAP.md) · [Raycast Store progress](docs/raycast-store.md)

## Install the Raycast extension

The extension includes Rerack's Swift window manager. To build it locally, use a Mac running macOS 15 or later with [Raycast](https://www.raycast.com/), full [Xcode](https://developer.apple.com/xcode/) with Swift 6, and [Node.js](https://nodejs.org/) 22.22.2 or newer with npm. For development, Node 26 matches the Raycast repository. Open Xcode once to complete setup.

**First install** — run this in Terminal from the folder where you want to keep the source.

```sh
git clone https://github.com/ronaldtebrake/rerack.git && npm --prefix rerack/raycast run setup
```

**Already cloned the repo?** From the repository root, run `npm --prefix raycast run setup`. The first build downloads the locked dependencies and can take several minutes. No separate CLI installation is required.

Setup uses [Raycast’s development command](https://developers.raycast.com/information/developer-tools/cli) to compile Swift and import Rerack. When Terminal says `built extension successfully`, press **Control C** to stop watching for changes. Rerack stays installed.

Open **Rerack** in Raycast and press **⌘ ⇧ A** for **Window Access**. Check permissions for Mission Control and the apps you want to save.

**Update** — from the repository root, run `git pull --ff-only && npm --prefix raycast run setup`.

For terminal use alone, [build the CLI](#use-the-cli) with Swift Package Manager. You can skip Raycast and Node.js.

## Save and restore in Raycast

1. **Save.** Arrange your windows, open **Rerack** and press **⌘ N**. If the list is empty, **Return** also opens the save form. Enter a name like `work` and press **⌘ Return**.
2. **Restore.** From any desktop, open **Rerack**, select `work` and press **Return**. Rerack checks each saved desktop, reopens missing apps, brings minimized windows out of the Dock and restores window sizes and positions.

One layout can contain a terminal and editor on Desktop 1, plus Slack and two side-by-side browser windows on Desktop 3. Restore uses Mission Control to visit desktops that need changes and tries to return you to the desktop you started on. Let it finish before switching desktops yourself.

### Other actions

Press **⌘ K** in the layout list to see all actions.

| Action | What it does |
| --- | --- |
| Save Current Layout · ⌘ N | Save another arrangement without replacing the selected layout. |
| Preview Restore · ⌘ ⇧ P | See which apps would reopen and which windows would move or be skipped. |
| Undo Last Restore · ⌘ Z | Put windows back where they were before the last restore. Skip windows you've since moved or closed. |
| Replace with Current Layout | Confirm to replace the entire saved snapshot with your current windows and running apps. |
| Delete Layout | Remove the selected layout after confirmation. Your open windows stay where they are. |
| Window Access · ⌘ ⇧ A | Check whether macOS lets Raycast read and move each app's windows. |

### Why is a window missing?

Open **Rerack** and press **⌘ ⇧ A** to check **Window Access** for running apps. Opening it doesn't change permissions, save a layout or move any windows.

- **Allowed** means Raycast has permission to ask the app for window positions and sizes and to move its windows. Check **Mission Control** here as well. Rerack uses it to select other desktops during Restore.
- **Needs access** means macOS hasn't granted that permission. Select the app, choose **Request Window Access** and review the macOS prompt. After granting access, refresh the list with **⌘ R**.

For example, if Chrome is missing from a saved layout, look for `com.google.Chrome`. Once Chrome is allowed, arrange its windows and use **Replace with Current Layout** to include them. Granting access doesn't change a layout you've already saved.

Raycast and your terminal can have different permissions. Check access from the one you use. On macOS 27.3 or later, Rerack requests access to the selected app. Earlier systems use a broader permission. Review [Apple’s access guidance](https://support.apple.com/en-us/149699) and manage permissions in **System Settings → Privacy & Security**.

## Use the CLI

The CLI and Raycast share layouts and undo history. From the repository root, run `swift run rerack demo` to print two simulated layouts without requesting permissions. The CLI has no third-party dependencies.

```sh
swift build -c release
.build/release/rerack apps
.build/release/rerack allow com.apple.Terminal
.build/release/rerack save code
.build/release/rerack code --dry-run
.build/release/rerack code
.build/release/rerack undo
```

Use the bundle IDs from `apps` with `allow`. Without a filter, Rerack saves accessible apps across desktops. To select specific apps, repeat `--app`.

```sh
swift run rerack save browsers --app com.apple.Safari --app com.google.Chrome
swift run rerack browsers
```

The following arguments work with either `swift run rerack` or `.build/release/rerack`.

| Arguments | What happens |
| --- | --- |
| `save` or no arguments | Save or restore the layout named `default`, respectively. |
| `save code --force` | Replace a layout with the current arrangement. |
| `code` | Reopen missing apps and restore their windows. |
| `undo --dry-run` | Preview an undo without applying it. |
| `list` or `show code` | List names or inspect a saved layout. |
| `delete code` | Delete a layout. The undo record is separate. |

Use `restore NAME` when a name is also a command. For JSON output, append `--json` to `apps`, `list`, `show`, or a restore or undo preview. Use `list --json --details` to include counts. Exit status `0` means success, `1` means an I/O failure, `2` means invalid input or an unmet requirement, and `3` indicates skipped or unverified placements.

## What gets restored

**Windows and apps.** Rerack remembers each window’s desktop, physical display, size and position. If you click the red close button and an app like Slack keeps its last window rectangle, Rerack can use that rectangle when reopening the app. A running app without a window record can still be saved by name, but macOS chooses where its new window appears. Each app manages its own documents, messages and sessions.

**Desktops and screens.** Reconnect the saved displays first. Rerack scales positions to each display’s usable area and checks the result. It matches windows by desktop, app and position. A missing desktop, a full-screen window, a window shared by several Spaces, or an app that refuses to open or resize can prevent an exact restore. Rerack does not create desktops or force an existing window from one Space to another. If macOS put a window on a different desktop, move it back in Mission Control and restore again. Desktop detection uses undocumented macOS window metadata and can vary by OS release.

**Chrome windows.** Rerack can reopen Chrome, request a new blank window if Chrome is already running, and restore window sizes and positions. Chrome decides which pages appear when it starts. Rerack never reads or restores your tabs. A minimized window can come back into view, including an Incognito window.

**Undo** restores the positions and minimized state of windows that still match the last restore. It leaves reopened apps and windows open.

## Privacy

Rerack works offline without an account, telemetry or a background service. It uses macOS window access to arrange apps. It never requests browser Automation or accesses the macOS Keychain. It collects no screenshots, window titles, browser URLs or page contents.

Layouts are owner-only JSON files in `~/Library/Application Support/Rerack/layouts`. They contain app identifiers, desktop and display identifiers, window positions, sizes and minimized state. The undo record in `history/undo.json` also contains temporary process and window IDs. Other software running as you may be able to read or change these files. Keep them private and restore only layouts you trust.

## Development

The [Swift core](raycast/swift/Sources/RerackCore/) handles window discovery, permissions, matching, placement, storage and undo. The [root package](Package.swift) compiles the CLI from those sources. The [extension package](raycast/swift/Package.swift) builds the same code through [Raycast’s Swift integration](https://github.com/raycast/extensions-swift-tools). TypeScript and React present Raycast’s lists, forms and actions.

After setup, run `npm --prefix raycast run dev` for live extension development. To check the CLI, the core and the packaged extension, run these commands from the repository root. The extension build generates the Swift bridge types before the TypeScript check.

```sh
swift test
swift build -c release
./tests/cli.sh
npm --prefix raycast run lint
npm --prefix raycast test
npm --prefix raycast run typecheck
```

The extension test builds the distribution package and exercises its compiled Swift helper. Automated desktop tests use synthetic windows. Try the same simulation in an isolated subshell.

```sh
(
  export RERACK_DEMO=1
  .build/release/rerack list
  .build/release/rerack code
  .build/release/rerack review --dry-run
  .build/release/rerack undo
)
```

Simulated layouts and history stay in a separate `Demo` directory. To change the data directory, set `RERACK_HOME` to an absolute path under a trusted, private parent folder. Let Rerack create it with owner-only permissions.

## License

[MIT](LICENSE).
