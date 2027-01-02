# Raycast Store submission plan

The [submission branch](https://github.com/ronaldtebrake/extensions/tree/add-rerack/extensions/rerack) contains the standalone Raycast extension. [Compare it with Raycast’s main branch](https://github.com/raycast/extensions/compare/main...ronaldtebrake:add-rerack). A pull request starts review. Raycast publishes the extension when the pull request merges.

## How the extension builds

[Raycast's Swift tooling](https://github.com/raycast/extensions-swift-tools) compiles [the Swift package](../raycast/swift/Package.swift) during `ray build`. The [TypeScript bridge](../raycast/src/cli.ts) imports the Swift entry point directly. Raycast bundles the result with the extension. The standalone Swift CLI is optional and shares the same window logic and layout files.

The [Raycast build workflow](https://github.com/raycast/extensions/blob/main/.github/workflows/extensions_build_publish.yml) uses an [action that disables npm install scripts and invokes Raycast directly](https://github.com/raycast/github-actions/blob/v1.19.0/ray-cli/ray_cli.sh#L257-L286). Keep everything required to build the extension inside `raycast/`, including both dependency lockfiles. Exclude generated executables and build directories. Review [Raycast's binary guidance](https://developers.raycast.com/basics/prepare-an-extension-for-store#binary-dependencies-and-additional-configuration) before submission.

## What goes in the fork

Copy `assets/`, `metadata/`, `src/`, `swift/Sources/`, the Swift manifest, both lockfiles and the extension’s root configuration, README and changelog. Keep the README focused on Store users.

Keep editable artwork, TypeScript and Swift tests, the Swift test target and the `setup`, `pretest` and `test` scripts in the Rerack repository.

## Review checklist

1. **Check a clean build.** Run the checks below from `extensions/rerack` in the fork. Use the Node version in Raycast’s `.node-version`. Run the distribution build before the standalone TypeScript check so Raycast generates the Swift bridge types.
2. **Test in Raycast.** In a clean account, verify the extension adds one command, **Rerack**. Check that **Return** opens the save form when the list is empty. Run the [two-screen desk test](../ROADMAP.md#1--prove-recovery-and-prepare-the-store-submission). Include permission denial and recovery, a missing monitor, a missing Space, a repeat restore and undo. Record results by macOS version and processor architecture.
3. **Check the media.** The [review template](https://github.com/raycast/extensions/blob/main/.github/pull_request_template.md) asks for a screencast. Show the windows before and after pressing **Return**. Capture only the Rerack panel and test windows with fictional content. Explain any side-by-side views of separate Spaces. The [Store screenshots](../raycast/metadata/) show the layout list, Preview Restore and the Actions menu. For updates, use [Raycast’s Capture Window command](https://developers.raycast.com/basics/prepare-an-extension-for-store#screenshots) with the same wallpaper for all three 2000 × 1250 PNGs. Run `python3 scripts/check_metadata_images.py extensions/rerack` from the fork root. Rerack itself needs no Screen Recording permission.
4. **Explain the scope.** Rerack recovers an arrangement you already had across desktops and displays. Leave layout design and tiling to Raycast’s built-in Window Management. Recheck [existing and pending alternatives](competition.md) and [Raycast's review criteria](https://manual.raycast.com/extensions-guidelines#reasons-to-be-rejected).
5. **Prepare the submission.** Recheck the SDK, manifest, author `ronald_te_brake`, 512 × 512 icon, [extension README](../raycast/README.md) and [changelog](../raycast/CHANGELOG.md). Follow the [official publication flow](https://developers.raycast.com/basics/publish-an-extension) or open a manual PR to `raycast/extensions`. Publishing opens a public review PR. Allow maintainer edits.

```sh
npm ci --ignore-scripts --include=dev
npm run lint
npm run build
npm run typecheck
npx ray validate --exit-on-error
```

In the Rerack repository, `swift test` runs the core tests and `npm --prefix raycast test` exercises the packaged Swift helper with simulated windows.

## What reviewers should know

The Swift package targets macOS 15 and later. Rerack uses Accessibility for window control and Mission Control to switch desktops. [Space detection](../raycast/swift/Sources/RerackCore/Spaces.swift) reads undocumented macOS metadata through `CGSMainConnectionID`, `CGSCopyManagedDisplaySpaces`, `CGSCopyWindowsWithOptionsAndTags` and `_AXUIElementGetWindow`. These interfaces can change between macOS versions. Ask reviewers whether this dependency is acceptable.

Rerack expects the original displays and desktops to be available. It cannot force an existing window back across Spaces. A restored minimized window may reveal private content. Chrome may open a blank replacement window. Undo leaves newly opened apps and windows open. The extension and CLI run offline without telemetry, browser scripting or Keychain access.
