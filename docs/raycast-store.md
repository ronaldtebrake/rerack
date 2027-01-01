# Raycast Store submission plan

Rerack has not been submitted to the Store. The [local source install](../README.md#install-the-raycast-extension) and the Store submission use the same [extension source](../raycast/).

## How the extension builds

[Raycast's Swift tooling](https://github.com/raycast/extensions-swift-tools) compiles [the Swift package](../raycast/swift/Package.swift) during `ray build`. The [TypeScript bridge](../raycast/src/cli.ts) imports the Swift entry point directly. Raycast bundles the result with the extension. The standalone Swift CLI is optional and shares the same window logic and layout files.

The [Raycast build workflow](https://github.com/raycast/extensions/blob/main/.github/workflows/extensions_build_publish.yml) uses an [action that disables npm install scripts and invokes Raycast directly](https://github.com/raycast/github-actions/blob/v1.19.0/ray-cli/ray_cli.sh#L257-L286). Keep everything required to build the extension inside `raycast/`, including both dependency lockfiles. Exclude generated executables and build directories. Review [Raycast's binary guidance](https://developers.raycast.com/basics/prepare-an-extension-for-store#binary-dependencies-and-additional-configuration) before submission.

## Before opening the PR

1. **Check a clean build.** Copy the tracked extension source into `extensions/rerack` in a fork of [raycast/extensions](https://github.com/raycast/extensions). On a Mac with Xcode and a supported Node version, run the checks below from that folder. Confirm the extension works with the standalone CLI absent.
2. **Test in Raycast.** In a clean account, verify the extension adds one command, **Rerack**. Check that **Return** opens the save form when the list is empty. Run the [two-screen desk test](../ROADMAP.md#1--prove-recovery-and-prepare-the-store-submission). Include permission denial and recovery, a missing monitor, a missing Space, a repeat restore and undo. Record results by macOS version and processor architecture.
3. **Capture proof.** Follow [Raycast's screenshot instructions](https://developers.raycast.com/basics/prepare-an-extension-for-store#screenshots). Save three 2000 × 1250 PNGs in `metadata/` showing the layout list, Preview Restore and Window Access with consistent wallpaper and synthetic data. Attach a real screencast of the multi-desktop test to the [review PR](https://github.com/raycast/extensions/blob/main/.github/pull_request_template.md).
4. **Explain the overlap.** Recheck [existing and pending alternatives](competition.md) and [Raycast's review criteria](https://manual.raycast.com/extensions-guidelines#reasons-to-be-rejected). Show how one restore can reopen a missing Chrome window on one desktop, wake Slack on another and leave correctly placed windows alone.
5. **Prepare the submission.** Recheck the SDK, manifest, author `ronald_te_brake`, 512 × 512 icon, [extension README](../raycast/README.md) and [changelog](../raycast/CHANGELOG.md). Follow the [official publication flow](https://developers.raycast.com/basics/publish-an-extension) or open a manual PR to `raycast/extensions`. Publishing opens a public review PR. Allow maintainer edits.

```sh
npm ci --ignore-scripts --include=dev
npm run lint
npx ray validate
npm test
```

The test script runs the distribution build and exercises the packaged Swift helper with simulated windows.

## What reviewers should know

The Swift package targets macOS 15 and later. Rerack uses Accessibility for window control and Mission Control to switch desktops. [Space detection](../raycast/swift/Sources/RerackCore/Spaces.swift) reads undocumented macOS metadata through `CGSCopyManagedDisplaySpaces`, `CGSCopyWindowsWithOptionsAndTags` and `_AXUIElementGetWindow`. These interfaces can change between macOS versions. Ask reviewers whether this dependency is acceptable.

Rerack expects the original displays and desktops to be available. It cannot force an existing window back across Spaces. A restored minimized window may reveal private content. Chrome may open a blank replacement window. Undo leaves newly opened apps and windows open. The extension and CLI run offline without telemetry, browser scripting or Keychain access.
