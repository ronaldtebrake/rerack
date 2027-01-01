# Rerack

Keep installation and maintenance simple. Preserve these commitments in the CLI and Raycast extension.

- **Keep everything open source and locally compiled.** Compile from checked-in Swift source with Swift Package Manager and Raycast’s native Swift integration. Keep one implementation in `raycast/swift/Sources/RerackCore` for the CLI and the extension. Keep TypeScript focused on the Raycast UI and its bridge. Never commit or download a prebuilt helper.
- **Restore browser windows and leave sessions to the browser.** Keep Chrome window reopening, sizing and placement across desktops and displays. Never read, save, log or replay browser tabs, URLs, window titles or page contents. Ignore any browser data in existing layouts. Never request browser Automation or access the macOS Keychain.
- **Maintain zero telemetry and network communication in Rerack itself.** Keep both the CLI and extension offline at runtime. Check new dependencies for network activity.
- **Protect user workspaces.** Keep layouts and undo records private to the owner. Never request permissions during capture or preview. Preview must not move windows, reopen apps or switch desktops. Verify window identity and desktop membership before changing a window.

Run `swift test`, `swift build -c release`, `./tests/cli.sh` and `npm --prefix raycast test` from the repository root. Automated restore tests use simulated windows and isolated data directories.
