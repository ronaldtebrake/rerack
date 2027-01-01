# Rerack

Keep installation and maintenance simple. Preserve these commitments in every change to the CLI and Raycast extension.

- **Keep everything open source and locally compiled.** Build Rerack from the checked-in source with Blood’s native tooling. The Raycast build must compile its bundled executable locally.
- **Keep Chrome tab capture opt-in and encrypted.** Default capture to off, including when replacing a layout. Encrypt saved URLs with a key stored in macOS Keychain. If encryption fails, leave the existing layout untouched. Never write plaintext URLs to disk, logs or command output.
- **Maintain zero telemetry and network communication in Rerack itself.** Keep both the CLI and extension offline at runtime. Check new dependencies for network activity. When a user explicitly restores tabs, Chrome loads the pages.
