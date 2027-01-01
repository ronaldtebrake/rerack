# Rerack

Save a snapshot of your Mac workspace across desktops and displays. After an update or a monitor disconnect, reconnect your screens and restore the snapshot from Raycast or the terminal.

## Save and restore in Raycast

Once you've [installed the extension](#install-the-raycast-extension), search for **Rerack** in Raycast.

1. **Save.** Arrange your windows across your desktops. Open **Save Window Layout**, enter a name like `work` and press **⌘ Return**. Leave **Save all tabs in regular Chrome windows** off unless you want to store full URLs.
2. **Restore.** From any desktop, open **Window Layouts**, select `work` and press **Return**. Rerack checks each saved desktop, reopens missing apps, brings minimized windows out of the Dock and restores window sizes and positions. To also reopen saved Chrome links, choose **⌘ K → Restore with Chrome Tabs** and confirm.

One layout can contain a terminal and editor on Desktop 1, plus Slack and two side-by-side browser windows on Desktop 3. Restore uses Mission Control to visit desktops that need changes and tries to return you to the desktop you started on. Let it finish before switching desktops yourself.

### Other actions

In **Window Layouts**, press **⌘ K** to see all actions.

| Action | What it does |
| --- | --- |
| Save Current Layout · ⌘ N | Save another arrangement without replacing the selected layout. |
| Preview Restore · ⌘ ⇧ P | See which apps would reopen, which windows would move and how many Chrome tabs were saved. |
| Restore with Chrome Tabs | Restore windows and open missing saved links after confirmation. Available for layouts with encrypted tabs. |
| Encrypt Saved Tabs | Protect unencrypted links in a trusted snapshot without opening Chrome or capturing your current desktop. |
| Undo Last Restore · ⌘ Z | Put windows back where they were before the last restore. Skip windows you've since moved or closed. |
| Replace with Current Layout | Save a fresh snapshot under the same name. Select Chrome tabs again to include your current links. |
| Delete Layout | Remove the selected layout after confirmation. Your open windows stay where they are. |
| Window Access · ⌘ ⇧ A | Check whether macOS lets Raycast read and move each app's windows. |

You can also run **Undo Window Restore** directly from Raycast search.

### Why is a window missing?

Open **Rerack → Window Access**. This is a permission check for running apps. Opening it doesn't change permissions, save a layout or move any windows.

- **Allowed** means Raycast has permission to ask the app for window positions and sizes and to move its windows. Check **Mission Control** here as well. Rerack uses it to select other desktops during Restore.
- **Needs access** means macOS hasn't granted that permission. Select the app, choose **Request Window Access** and review the macOS prompt. After granting access, refresh the list with **⌘ R**.

For example, if Chrome is missing from a saved layout, look for `com.google.Chrome`. Once Chrome is allowed, arrange its windows and use **Replace with Current Layout** to include them. Granting access doesn't change a layout you've already saved.

Raycast and your terminal can have different permissions. Check access from the one you use. On macOS 27.3 or later, Rerack requests access to the selected app. Earlier systems use a broader permission. Review [Apple’s access guidance](https://support.apple.com/en-us/149699) and manage permissions in **System Settings → Privacy & Security**.

## Install the Raycast extension

You'll need an Apple Silicon Mac with macOS 15 or later, Xcode Command Line Tools, [Blood](https://github.com/anomalyco/blood#get-started), [Raycast](https://www.raycast.com/) and Node.js 22.22.2 or newer with npm.

From the repository root, run the following to install the extension locally.

```sh
cd raycast
npm ci --ignore-scripts
npm run dev
```

The build compiles Rerack in Blood, bundles the executable with the extension and loads the commands into Raycast. Once the commands appear in Raycast, you can stop the development process with **Ctrl C**. Run `npm run dev` again after changing the Blood source to refresh the bundled executable.

The TypeScript and React code presents Raycast’s lists, forms and actions. Blood handles window discovery, permissions, matching, placement, storage and undo. The extension and CLI share saved layouts.

## Use the CLI

From the repository root, run `blood run -- demo` to print two simulated layouts without requesting permissions. Build the standalone CLI with `blood build --release`.

```sh
./rerack apps
./rerack allow com.apple.Terminal
./rerack save code
./rerack code --dry-run
./rerack code
./rerack undo
```

Use the bundle IDs from `./rerack apps` with `allow`. Without a filter, Rerack saves accessible apps across desktops. To select specific apps, repeat `--app`. Use `--tabs` when saving to include Chrome URLs. Use it again when restoring to open missing tabs. Without it, restore leaves saved URLs alone.

```sh
./rerack save browsers --app com.apple.Safari --app com.google.Chrome
./rerack save work --tabs
./rerack restore work --tabs
```

| Command | What it does |
| --- | --- |
| `./rerack save` · `./rerack` | Save or restore the layout named `default`. |
| `./rerack save code --force` | Replace a layout with the current arrangement. |
| `./rerack code` | Reopen missing apps and restore their windows. |
| `./rerack protect work` | Encrypt existing links in a trusted layout. Your current desktop stays as it is. |
| `./rerack undo --dry-run` | Preview an undo without applying it. |
| `./rerack list` · `./rerack show code` | List names or inspect a saved layout. |
| `./rerack delete code` | Delete a layout. The undo record is separate. |

Use `./rerack restore NAME` when a name is also a command. For JSON output, append `--json` to `apps`, `list`, `show`, or a restore or undo preview. Use `list --json --details` to include counts. Exit status `0` means success, `1` means an I/O failure, `2` means invalid input or an unmet requirement, and `3` indicates skipped or unverified placements.

## What gets restored

**Windows and apps.** Rerack remembers each window’s desktop, physical display, size and position. If you click the red close button and an app like Slack keeps its last window rectangle, Rerack can use that rectangle when reopening the app. A running app without a window record can still be saved by name, but macOS chooses where its new window appears. Each app manages its own documents, messages and sessions.

**Desktops and screens.** Reconnect the saved displays first. Rerack scales positions to each display’s usable area and checks the result. It matches windows by desktop, app and position. A missing desktop, a full-screen window, a window shared by several Spaces, or an app that refuses to open or resize can prevent an exact restore. Rerack does not create desktops or force an existing window from one Space to another. If macOS put a window on a different desktop, move it back in Mission Control and restore again. Desktop detection uses undocumented macOS window metadata and can vary by OS release.

**Chrome tabs.** With tab capture enabled, Rerack asks Chrome for the full HTTP and HTTPS URLs in each regular window. macOS may ask for Automation access to Chrome. Rerack skips Incognito URLs, internal pages, local files, URLs with embedded credentials and windows it cannot tell apart. It saves up to 512 web tabs per layout and rejects larger snapshots. Preview counts saved tabs without reading live tabs.

Tab restore opens missing links and leaves existing tabs alone. **Links may open in a different Chrome profile.** Rerack cannot verify the original profile. Use **Restore Windows Only** if you keep personal and work accounts separate. Rerack does not record cookies, tab groups, scroll positions or the selected tab. Window placement can bring minimized windows back into view, including Incognito windows, even with tab capture off.

**Undo** restores the positions and minimized state of windows that still match the last restore. It leaves reopened apps and tabs open.

## Privacy

Rerack has no network client, telemetry or background service. It never captures screenshots or reads page contents. Opening a saved URL lets Chrome load that site as usual.

Rerack creates owner-only JSON files in `~/Library/Application Support/Rerack/layouts`. App identifiers, desktop and display identifiers, window rectangles, minimized state and saved tab counts remain readable. The undo record in `history/undo.json` contains temporary process and window IDs.

**Chrome URLs are encrypted on save.** Rerack uses Blood’s [AES-256-GCM](https://csrc.nist.gov/pubs/sp/800/38/d/final) implementation with a fresh random nonce for each save. The key stays in the local [macOS Keychain](https://developer.apple.com/documentation/technotes/tn3137-on-mac-keychains) under **Rerack Chrome Tabs**. Tab restore verifies the encrypted links, layout name and window destinations before opening apps or moving windows. Renaming or editing the file outside Rerack can prevent verification.

macOS may ask for Keychain access when you use a different build or switch between Raycast and the CLI. Denying access stops the tab operation. Rerack never falls back to saving readable URLs. Listing, previewing, deleting and restoring windows alone require no Keychain access. A copy of the layout without the matching key cannot recover the saved links.

If a layout is marked **Unencrypted tabs**, only trust snapshots you created and control. Choose **Encrypt Saved Tabs** or run `./rerack protect NAME` before reopening those links. This updates the selected layout in place. Copies and backups are unchanged.

**Full URLs can contain private links, search terms or access tokens.** Keep layouts and backups private. Other software running as you may be able to read or change these files. Only restore layouts you trust. To stop keeping URLs, replace the layout with tab capture off. Rerack omits URLs from CLI output (including `show --json`), Raycast, previews and undo records.

Rerack expects private, user-owned data directories and files. Avoid shared or synced locations. For automation, pass the `revision` from `list --json --details` or a JSON preview with `restore NAME --tabs --revision ID` to reject a changed snapshot. Raycast does this automatically when you confirm a tab restore.

## Development

[package.blood](package.blood) pins the compiler. Once the compiler and npm dependencies are installed, you can run these checks offline from the repository root.

```sh
blood check
blood lint
blood test
blood build --release
./tests/cli.sh
(cd raycast && npm test)
```

The extension test builds the package and exercises its connection to the bundled Blood executable. Automated tests use simulated windows. To try the same simulation in an isolated subshell, run the following.

```sh
(
  export RERACK_DEMO=1
  ./rerack list
  ./rerack code
  ./rerack review --dry-run
  ./rerack undo
)
```

Simulated layouts and history stay in a separate `Demo` directory. To change the data directory, set `RERACK_HOME` to an absolute path under a trusted, private parent folder. Let Rerack create it with owner-only permissions.

## License

[MIT](LICENSE). The [Blood notices](ThirdParty/Blood/) accompany binary distributions.
