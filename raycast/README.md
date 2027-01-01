# Rerack

Save your Mac workspace before you unplug a monitor. Reconnect your displays, open **Rerack Window Layouts** and press **Return** to restore your saved arrangement across existing desktops.

## Set up

Rerack requires macOS 15 or later. The extension includes its Swift window manager. The standalone command-line tool is optional. To build from source, follow the [local installation instructions](https://github.com/ronaldtebrake/rerack#install-the-raycast-extension).

1. Open **Window Access** in Raycast. Check Mission Control and the apps you want to save. For each missing permission, choose **Request Window Access**, review the macOS prompt and refresh the list with **⌘ R**.
2. Arrange your windows across desktops. Open **Save Window Layout**, name the snapshot and press **⌘ Return**.
3. Open **Rerack Window Layouts** and select the snapshot. Press **⌘ ⇧ P** to preview or **Return** to restore. Let Rerack finish switching desktops.
4. **Undo Window Restore** reverses placement for windows that still match. Reopened apps and windows stay open.

## What to expect

Rerack visits existing desktops and tries to return you to the one you started on. It cannot create a missing desktop or force a window onto another Space. Moving an existing window back to its saved desktop before retrying can help. Full-screen and shared windows may be skipped. Desktop detection uses undocumented macOS window metadata and can vary by OS release.

Chrome can open a blank replacement window. Chrome manages its own tabs. Restoring a minimized window can reveal a private browser window.

Layouts stay on your Mac in `~/Library/Application Support/Rerack/layouts`. Rerack uses app and display identifiers, desktop identifiers and window geometry. It never saves window titles, URLs or page contents. It runs offline without Keychain access, browser Automation, a background service or telemetry.
