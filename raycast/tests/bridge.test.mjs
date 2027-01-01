import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { test } from "node:test";
import { mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { createClient } from "../src/bridge.ts";

test("the Raycast client drives the packaged Blood executable", async (t) => {
  const root = await mkdtemp(join(tmpdir(), "rerack extension "));
  t.after(() => rm(root, { recursive: true, force: true }));
  process.env.RERACK_HOME = root;
  process.env.RERACK_DEMO = "1";
  const binary = fileURLToPath(new URL("../dist/assets/rerack", import.meta.url));
  const client = createClient(binary);

  // Verify simulation before asking for app metadata or triggering a move.
  assert.deepEqual(await client.listLayouts(), [
    { name: "code", windows: 2, apps: 0, displays: 2, tabs: false, tab_count: 0, revision: "", unavailable: false },
    { name: "review", windows: 3, apps: 0, displays: 2, tabs: false, tab_count: 0, revision: "", unavailable: false },
  ]);
  assert.ok((await client.listApps()).every((app) => app.allowed && app.bundle.startsWith("demo.")));
  await client.allowApp("demo.Terminal");
  await client.saveLayout("Daily desk");
  await assert.rejects(client.saveLayout("Daily desk"), /already exists/);
  await assert.rejects(client.saveLayout("--force"));
  await assert.rejects(client.restoreLayout("--help"));
  await assert.rejects(client.saveLayout("../outside"));
  const daily = async () => (await client.listLayouts()).find((item) => item.name === "Daily desk");
  const defaults = await daily();
  assert.equal(defaults.tabs, false);
  await client.saveLayout("Daily desk", { overwrite: true, tabs: true });
  assert.equal((await daily()).tabs, true);
  await client.saveLayout("Daily desk", { overwrite: true });
  assert.deepEqual(await daily(), defaults);
  assert.equal((await client.previewLayout("review")).moves.length, 3);
  assert.equal((await client.previewLayout("Daily desk")).unchanged, 5);
  await client.restoreLayout("review");
  assert.equal((await client.previewLayout("review")).unchanged, 3);
  await client.undoLayout();
  assert.equal((await client.previewLayout("Daily desk")).unchanged, 5);

  // Preview leaves a closed app alone. Restore reopens it.
  const active = join(root, "Demo", "desktop", "active.json");
  const desktop = JSON.parse(await readFile(active, "utf8"));
  desktop.layout.windows = desktop.layout.windows.filter((slot) => slot.bundle !== "demo.Chrome");
  await writeFile(active, JSON.stringify(desktop));
  const preview = await client.previewLayout("Daily desk");
  assert.deepEqual(preview.reopen, ["demo.Chrome"]);
  assert.deepEqual(preview.skipped, []);
  assert.equal(preview.unchanged, 4);
  assert.deepEqual(JSON.parse(await readFile(active, "utf8")), desktop);
  await client.restoreLayout("Daily desk");
  const restored = await client.previewLayout("Daily desk");
  assert.deepEqual(restored.reopen, []);
  assert.equal(restored.unchanged, 5);

  // The user should see which app is unavailable on a partial restore.
  const saved = join(root, "Demo", "layouts", "Daily desk.json");
  const layout = JSON.parse(await readFile(saved, "utf8"));
  layout.layout.windows[0].bundle = "demo.Unavailable";
  await writeFile(saved, JSON.stringify(layout));
  assert.deepEqual((await client.previewLayout("Daily desk")).skipped, ["demo.Unavailable"]);
  await assert.rejects(client.restoreLayout("Daily desk"), /demo\.Unavailable/);

  // Plaintext entries are never replayed, even with explicit --tabs.
  layout.layout.windows[0].bundle = "com.google.Chrome";
  layout.layout.tabs = true;
  layout.layout.windows[0].tabs = ["https://example.org/private?token=sample"];
  await writeFile(saved, JSON.stringify(layout));
  const unprotected = await daily();
  assert.equal(unprotected.revision, "");
  await assert.rejects(client.protectLayout("Daily desk"), /demo does not use Keychain/);
  assert.deepEqual(JSON.parse(await readFile(saved, "utf8")), layout);
  assert.throws(() => execFileSync(binary, ["restore", "--tabs", "--", "Daily desk"], { stdio: "pipe" }), /unencrypted links/);
  const shown = execFileSync(binary, ["show", "--json", "--", "Daily desk"], { encoding: "utf8" });
  assert.doesNotMatch(shown, /example\.org|token=sample/);
  assert.deepEqual(JSON.parse(shown).windows[0].tabs, []);
  // A synthetic encrypted envelope is enough for preview. No Keychain use.
  layout.layout.windows[0].tabs = [];
  layout.layout.workspace = true;
  layout.layout.encrypted_tabs = {
    count: 1, nonce: Buffer.alloc(12, 3).toString("base64"), payload: Buffer.alloc(48, 7).toString("base64"),
  };
  await writeFile(saved, JSON.stringify(layout));
  const withTabs = await daily();
  const tabPreview = await client.previewLayout("Daily desk");
  assert.equal(withTabs.tab_count, 1);
  assert.equal(tabPreview.tab_count, 1);
  assert.match(tabPreview.revision, /^[a-f0-9]{64}$/);
  assert.equal(tabPreview.revision, withTabs.revision);
  const publicOutputs = JSON.stringify([withTabs, tabPreview, unprotected]) +
    execFileSync(binary, ["show", "--json", "--", "Daily desk"], { encoding: "utf8" });
  assert.doesNotMatch(publicOutputs, /example\.org|token=sample/);
  assert.ok(!publicOutputs.includes(layout.layout.encrypted_tabs.payload));
  // The count stays the same, but the encrypted links changed after confirmation.
  layout.layout.encrypted_tabs.payload = Buffer.alloc(48, 8).toString("base64");
  await writeFile(saved, JSON.stringify(layout));
  await assert.rejects(client.restoreLayout("Daily desk", withTabs.revision), /Layout changed/);
  assert.notEqual((await daily()).revision, withTabs.revision);

  await writeFile(saved, "{");
  assert.equal((await daily()).unavailable, true);
  assert.equal((await client.listLayouts()).filter((item) => !item.unavailable).length, 2);
  await assert.rejects(client.restoreLayout("Daily desk"));

  await client.deleteLayout("Daily desk");
  assert.equal((await client.listLayouts()).length, 2);
});
