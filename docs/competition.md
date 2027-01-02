# What Mac users can already do

Research snapshot from 1 January 2027, with Snapset and Window Layouts checked on 2 January. This review uses product documentation, Store listings, public source and open pull requests. It covers advertised behavior and selected code paths. We haven't run these products side by side. Prices are listed US dollar prices when checked and may change.

## The decision

Compete on **recovering a disrupted workspace across existing Spaces, with a clear account of what changed**. Raycast already covers everyday arrangement. Several Mac apps already restore multiple Spaces. A useful test for Rerack is a missing second browser window on one desktop while the editor on another desktop stays undisturbed. Run the same command twice and show the result.

## Already in Raycast

| Alternative | Why people choose it | What this means for Rerack |
| --- | --- | --- |
| [Raycast Window Management](https://manual.raycast.com/window-management#save-current-layout) | Users can save visible windows, edit multi-display layouts and specify what apps open. [Raycast 2.2](https://www.raycast.com/changelog/macos/2-2) supports several windows of one app. The [2.12 macOS notes](https://www.raycast.com/changelog/macos/2-12) describe applying layouts to the current Space. | The strongest default for a single working desktop. Show the difference between gathering windows onto one Space and repairing two existing desktops in one pass. Verify this comparison on the current Mac build before making a public claim. |
| [Snapset](https://www.raycast.com/seiya_nishi/snapset) | Restores across displays and Spaces, reopens missing apps and can recover browser tabs and Finder folders. The [Raycast extension](https://github.com/raycast/extensions/blob/27f6de4ba59c6c061ca24c142e2ed2e07b98f82b/extensions/snapset/src/snapset.ts#L44-L93) sends save and restore requests to a separate Mac app that [costs $35 once](https://snapset.co/#pricing). | Both products recover a workspace across Spaces. Rerack is free and open source, with the Swift engine included in the extension. Users can preview changes and undo placements for windows that still match. Layouts omit window titles, URLs and folder paths. |
| [Window Layouts](https://www.raycast.com/teemu_suvinen/window-layouts) | Raycast Pro users can tile windows and save named arrangements. Its [desktop selection](https://github.com/raycast/extensions/blob/27f6de4ba59c6c061ca24c142e2ed2e07b98f82b/extensions/window-layouts/src/utils/get-desktop-context.ts#L24-L30) uses the active desktop. Its [restore loop](https://github.com/raycast/extensions/blob/27f6de4ba59c6c061ca24c142e2ed2e07b98f82b/extensions/window-layouts/src/restore-layout.tsx#L33-L58) matches open windows by app name. | Rerack visits existing Spaces in one restore and can request a missing app or a replacement Chrome window. It cannot move an existing window between Spaces. |
| [Spencer for Raycast](https://www.raycast.com/joemaffei/spencer-workspaces) | [Spencer](https://macspencer.app/) manages native Spaces, creates and removes desktops, and supports full screen and Split View. A single Mac costs $25 plus tax after a trial. The [extension](https://github.com/raycast/extensions/tree/main/extensions/spencer-workspaces) calls its installed CLI and can create hotkey commands. | This is the closest test for multi-Space recovery. Spencer's FAQ distinguishes launching apps from recreating closed windows. Show Rerack requesting a blank second Chrome window while keeping the first. Spencer is stronger when the desktops themselves are missing. |
| [LayoutLock for Raycast](https://www.raycast.com/brkgng/layoutlock) | Its [local bridge](https://github.com/raycast/extensions/tree/main/extensions/layoutlock) calls a native app. [LayoutLock](https://layoutlock.app/) offers relative positioning, fallback displays, app relaunch and hotkeys. Three layouts are free. $14.99 once adds unlimited layouts, display suggestions and custom restore order. | Its [documented model](https://github.com/Brkgng/LayoutLock) targets active desktops per display on macOS 26+. Rerack can show a preview inside Raycast and visit other saved desktops. LayoutLock offers a more convenient fallback when a screen is missing. |

## Other Mac tools

| Alternative | Why people choose it | What this means for Rerack |
| --- | --- | --- |
| [Spaceset](https://spaceset.app/guides/save-restore-macos-spaces-layout/) | Strong fit for people switching projects. Restore just one desktop or edit the arrangement visually. [Two workspaces are free](https://spaceset.app/pricing/). Pro adds display automation and desktop migration, with a regular single-Mac price of $25. | A one-desktop repair can be more useful than replaying a whole snapshot. Start with retrying skipped windows, then add a display scope. |
| [LayoutKeeper](https://github.com/tumingke0/LayoutKeeper) | Open source. Can ask before restoring on reconnect or run automatically. Its documentation calls out a single external monitor, macOS 26+ for returning windows to their desktop and skipped minimized windows. | Open source and reconnect recovery already exist together. Check minimized windows explicitly and make display compatibility clear before the user acts. |
| [Moom](https://manytricks.com/moom/) | $15. The [manual](https://manytricks.com/moom/help/customactions.html) describes triggers for display count, configuration changes, wake and unlock. A separate layout is needed for each Space. | Automatic recovery is attractive after a dock change. First offer the right layout when the user opens Raycast, without introducing a background process. |

## Other submissions under review

[Ikuna](https://github.com/raycast/extensions/pull/36295) proposes workspace switching and capture alongside activity and focus features. [MacZones](https://github.com/raycast/extensions/pull/35759) proposes window zones and scenes. Both PRs were open when checked. Recheck their status before submitting. Raycast [considers overlapping open submissions](https://manual.raycast.com/extensions-guidelines#reasons-to-be-rejected) as well as shipped products.

## What to validate with users

Ask a tester to rebuild a real desk with their current tool, then repeat the same disruption in Rerack. Count manual moves, incorrect desktop placements and unexpected windows. Ask which window they were least confident about before pressing Return. Check whether a new user can grant window access and save a first layout entirely from Raycast. These questions decide the order of work in the [roadmap](../ROADMAP.md).
