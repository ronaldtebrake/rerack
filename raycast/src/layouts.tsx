import {
  Action, ActionPanel, Alert, Color, Form, Icon, List, Toast,
  closeMainWindow, confirmAlert, showHUD, showToast, useNavigation,
} from "@raycast/api";
import { useCallback, useEffect, useState } from "react";
import type { LayoutInfo } from "./bridge";
import {
  allowApp, deleteLayout, listApps, listLayouts, previewLayout,
  protectLayout, restoreLayout, saveLayout, undoLayout,
} from "./cli";

type Refresh = () => void;

function message(error: unknown) {
  return error instanceof Error ? error.message : String(error);
}

// Discard late responses when a view closes or the user requests fresh data.
function useQuery<T>(load: () => Promise<T>) {
  const [revision, setRevision] = useState(0);
  const [data, setData] = useState<T>();
  const [error, setError] = useState<string>();
  const [loading, setLoading] = useState(true);
  useEffect(() => {
    let active = true;
    setLoading(true);
    load().then(
      (value) => {
        if (!active) return;
        setData(value);
        setError(undefined);
        setLoading(false);
      },
      (reason) => {
        if (!active) return;
        setData(undefined);
        setError(message(reason));
        setLoading(false);
      },
    );
    return () => { active = false; };
  }, [load, revision]);
  return { data, error, loading, refresh: () => setRevision((n) => n + 1) };
}

async function run(title: string, operation: () => Promise<string>, refresh?: Refresh) {
  // Release focus before Mission Control switches desktops.
  if (!refresh) {
    await closeMainWindow();
    try {
      await showHUD(await operation());
    } catch (error) {
      await showToast({ style: Toast.Style.Failure, title: "Rerack could not finish", message: message(error) });
    }
    return;
  }
  const toast = await showToast({ style: Toast.Style.Animated, title });
  try {
    const result = await operation();
    toast.style = Toast.Style.Success;
    toast.title = result;
    refresh();
  } catch (error) {
    toast.style = Toast.Style.Failure;
    toast.title = "Rerack could not finish";
    toast.message = message(error);
    refresh();
  }
}

function RefreshAction({ refresh }: { refresh: Refresh }) {
  return <Action title="Refresh" icon={Icon.ArrowClockwise} shortcut={{ modifiers: ["cmd"], key: "r" }} onAction={refresh} />;
}

function AccessAction() {
  return <Action.Push title="Window Access" icon={Icon.Key} shortcut={{ modifiers: ["cmd", "shift"], key: "a" }} target={<Access />} />;
}

export function Access() {
  const { data: apps, loading, error, refresh } = useQuery(listApps);
  return (
    <List isLoading={loading} navigationTitle="Window Access" searchBarPlaceholder="Find an app by bundle ID…">
      {!loading && (
        <List.EmptyView
          title={error ? "Couldn’t Check Access" : "No Matching Apps"}
          description={error ?? "Open an app and refresh this list."}
          actions={<ActionPanel><RefreshAction refresh={refresh} /></ActionPanel>}
        />
      )}
      <List.Section title="Window Access" subtitle="Raycast can read and move windows of allowed apps">
        {apps?.map(({ bundle, allowed, status }) => (
          <List.Item
            key={bundle}
            title={bundle}
            subtitle={status || undefined}
            icon={Icon.AppWindow}
            accessories={[{ tag: { value: allowed ? "Allowed" : "Needs access", color: allowed ? Color.Green : Color.Orange } }]}
            actions={
              <ActionPanel>
                {!allowed && (
                  <Action
                    title="Request Window Access"
                    icon={Icon.Key}
                    onAction={async () => {
                      if (await confirmAlert({
                        title: `Request window control for ${bundle}?`,
                        message: "Raycast needs access to read and move windows. Before macOS 27.3 this permission applies to all apps.",
                        primaryAction: { title: "Request Access" },
                      })) {
                        await run("Requesting access…", () => allowApp(bundle), refresh);
                      }
                    }}
                  />
                )}
                <RefreshAction refresh={refresh} />
              </ActionPanel>
            }
          />
        ))}
      </List.Section>
    </List>
  );
}

export function SaveLayout({ replace, onSaved }: { replace?: LayoutInfo; onSaved?: Refresh }) {
  const { pop } = useNavigation();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string>();

  async function submit({ name, tabs }: { name?: string; tabs: boolean }) {
    if (busy) return;
    setBusy(true);
    try {
      const result = await saveLayout(replace?.name ?? name ?? "", { overwrite: !!replace, tabs });
      if (onSaved) {
        onSaved();
        pop();
        await showToast({ style: Toast.Style.Success, title: result });
      } else {
        await showHUD(result);
      }
    } catch (reason) {
      setError(message(reason));
    } finally {
      setBusy(false);
    }
  }

  return (
    <Form
      navigationTitle={replace ? "Replace Window Layout" : "Save Window Layout"}
      isLoading={busy}
      actions={
        <ActionPanel>
          <Action.SubmitForm title={replace ? "Replace Layout" : "Save Layout"} icon={Icon.SaveDocument} onSubmit={submit} />
          <AccessAction />
        </ActionPanel>
      }
    >
      {replace ? (
        <Form.Description title="Layout Name" text={replace.name} />
      ) : (
        <Form.TextField id="name" title="Layout Name" placeholder="Development" autoFocus error={error} onChange={() => setError(undefined)} />
      )}
      {replace && error && <Form.Description title="Couldn’t Replace" text={error} />}
      <Form.Description text="Save all desktops, including minimized windows and running apps with closed windows. Restore uses Mission Control to visit desktops that need changes." />
      <Form.Separator />
      <Form.Checkbox id="tabs" title="Chrome" label="Save all tabs in regular Chrome windows" defaultValue={false} storeValue={false} />
      {!!replace?.tab_count && <Form.Description text="Replacing this layout removes its saved links. Check the box to capture your current tabs." />}
      <Form.Description text="Rerack encrypts full web links using a key in your Mac’s Keychain. macOS may ask for Chrome Automation or Keychain access. Incognito URLs are skipped. Restore can bring minimized Incognito windows into view." />
    </Form>
  );
}

function tabLabel(count: number) {
  return `${count} saved Chrome tab${count === 1 ? "" : "s"}`;
}

function RestoreActions({ layout, onRestored }: { layout: Pick<LayoutInfo, "name" | "tab_count" | "revision">; onRestored?: Refresh }) {
  const { name, tab_count: tabCount, revision } = layout;
  const restore = (confirmedRevision?: string) =>
    run("Restoring windows…", async () => {
      const result = await restoreLayout(name, confirmedRevision);
      onRestored?.();
      return result;
    });
  return (
    <>
      <Action
        title={tabCount ? "Restore Windows Only" : "Restore Layout"}
        icon={Icon.AppWindowGrid2x2}
        onAction={() => restore()}
      />
      {tabCount > 0 && !!revision && (
        <Action
          title="Restore with Chrome Tabs"
          icon={Icon.Globe}
          onAction={async () => {
            if (await confirmAlert({
              title: `Restore ${tabLabel(tabCount)}?`,
              message: "Rerack can’t verify the original Chrome profile. Missing links may open in a different account. Existing tabs stay open.",
              primaryAction: { title: "Restore with Tabs" },
            })) await restore(revision);
          }}
        />
      )}
    </>
  );
}

function Preview({ name }: { name: string }) {
  // Raycast can retain its last view after a HUD. Discard a completed preview
  // so reopening the extension cannot show moves that have already happened.
  const { pop } = useNavigation();
  const { data, loading, error, refresh } = useQuery(useCallback(() => previewLayout(name), [name]));
  const actions = (
    <ActionPanel>
      {data && <RestoreActions layout={data} onRestored={pop} />}
      <RefreshAction refresh={refresh} />
      <AccessAction />
    </ActionPanel>
  );

  return (
    <List isLoading={loading} navigationTitle={`Preview · ${name}`} searchBarPlaceholder="Find a window…">
      {!loading && (
        <List.EmptyView
          title={error ? "Preview Unavailable" : data?.moves.length || data?.reopen.length || data?.skipped.length || data?.tab_count ? "No Matching Windows" : "All Windows in Place"}
          description={error ?? name}
          actions={actions}
        />
      )}
      {data && (
        <List.Section title={`${data.reopen.length} app${data.reopen.length === 1 ? "" : "s"} to reopen · ${data.moves.length} to move · ${data.unchanged} in place · ${data.skipped.length} skipped`}>
          {data.tab_count > 0 && (
            <List.Item
              title={tabLabel(data.tab_count)}
              icon={Icon.Globe}
              subtitle={data.revision ? "Use Restore with Chrome Tabs to open missing links" : "Choose Encrypt Saved Tabs in Window Layouts first."}
              actions={actions}
            />
          )}
          {data.reopen.map((bundle, index) => (
            <List.Item
              key={`reopen-${index}`}
              title={bundle}
              icon={{ source: Icon.AppWindow, tintColor: Color.Green }}
              accessories={[{ tag: { value: "Will reopen", color: Color.Green } }]}
              actions={actions}
            />
          ))}
          {data.moves.map(({ bundle, display, rect }, index) => (
            <List.Item
              key={`move-${index}`}
              title={bundle}
              icon={{ source: Icon.ArrowRight, tintColor: Color.Blue }}
              subtitle={`Display ${data.displays.findIndex((screen) => screen.id === display) + 1}`}
              accessories={[{ text: `${rect.w} × ${rect.h} at (${rect.x}, ${rect.y})` }]}
              actions={actions}
            />
          ))}
          {data.skipped.map((bundle, index) => (
            <List.Item
              key={`skip-${index}`}
              title={bundle}
              icon={{ source: Icon.ExclamationMark, tintColor: Color.Orange }}
              accessories={[{ text: "No matching window" }]}
              actions={actions}
            />
          ))}
        </List.Section>
      )}
    </List>
  );
}

function LayoutActions({ layout, refresh }: { layout?: LayoutInfo; refresh: Refresh }) {
  async function remove(name: string) {
    if (!(await confirmAlert({
      title: `Delete “${name}”?`,
      message: "Permanently remove this layout from your Mac.",
      primaryAction: { title: "Delete", style: Alert.ActionStyle.Destructive },
    }))) return;
    await run("Deleting layout…", () => deleteLayout(name), refresh);
  }

  return (
    <ActionPanel>
      {layout && (
        <ActionPanel.Section>
          <RestoreActions layout={layout} />
          {layout.tab_count > 0 && !layout.revision && (
            <Action
              title="Encrypt Saved Tabs"
              icon={Icon.Key}
              onAction={async () => {
                if (await confirmAlert({
                  title: `Encrypt the saved links in “${layout.name}”?`,
                  message: "Only continue if you trust this layout. Rerack uses Keychain to protect the saved links. Your current desktop stays as it is.",
                  primaryAction: { title: "Encrypt Saved Tabs" },
                })) await run("Encrypting tabs…", () => protectLayout(layout.name), refresh);
              }}
            />
          )}
          <Action.Push title="Preview Restore" icon={Icon.Eye} shortcut={{ modifiers: ["cmd", "shift"], key: "p" }} target={<Preview name={layout.name} />} />
        </ActionPanel.Section>
      )}
      <ActionPanel.Section>
        <Action.Push title="Save Current Layout" icon={Icon.Plus} shortcut={{ modifiers: ["cmd"], key: "n" }} target={<SaveLayout onSaved={refresh} />} />
        <Action title="Undo Last Restore" icon={Icon.Undo} shortcut={{ modifiers: ["cmd"], key: "z" }} onAction={() => run("Undoing restore…", undoLayout)} />
        <AccessAction />
        <RefreshAction refresh={refresh} />
      </ActionPanel.Section>
      {layout && (
        <ActionPanel.Section>
          <Action.Push title="Replace with Current Layout" icon={Icon.SaveDocument} target={<SaveLayout replace={layout} onSaved={refresh} />} />
          <Action title="Delete Layout" icon={Icon.Trash} style={Action.Style.Destructive} onAction={() => remove(layout.name)} />
        </ActionPanel.Section>
      )}
    </ActionPanel>
  );
}

function layoutSize({ windows, apps }: LayoutInfo) {
  const count = `${windows} window${windows === 1 ? "" : "s"}`;
  return apps ? `${count} + ${apps} app${apps === 1 ? "" : "s"}` : count;
}

export default function Layouts() {
  const { data: layouts, loading, error, refresh } = useQuery(listLayouts);
  return (
    <List isLoading={loading} searchBarPlaceholder="Find a saved layout…">
      {!loading && (
        <List.EmptyView
          icon={error ? Icon.ExclamationMark : Icon.AppWindowGrid2x2}
          title={error ? "Couldn’t Load Layouts" : layouts?.length ? "No Matching Layouts" : "Save Your First Layout"}
          description={error ?? "Arrange your windows across desktops, then press Return to save a layout."}
          actions={error ? <ActionPanel><RefreshAction refresh={refresh} /></ActionPanel> : <LayoutActions refresh={refresh} />}
        />
      )}
      {layouts?.map((layout) => layout.unavailable ? (
        <List.Item
          key={layout.name}
          title={layout.name}
          icon={{ source: Icon.ExclamationMark, tintColor: Color.Orange }}
          subtitle="Check the layout file and its permissions"
          actions={<LayoutActions refresh={refresh} />}
        />
      ) : (
        <List.Item
          key={layout.name}
          title={layout.name}
          icon={{ source: Icon.AppWindowGrid2x2, tintColor: Color.Blue }}
          accessories={[
            { icon: Icon.AppWindow, text: layoutSize(layout) },
            ...(layout.tab_count > 0 ? [{ icon: Icon.Globe, text: layout.revision ? tabLabel(layout.tab_count) : "Unencrypted tabs" }] : []),
            { icon: Icon.Monitor, text: `${layout.displays} display${layout.displays === 1 ? "" : "s"}` },
          ]}
          actions={<LayoutActions layout={layout} refresh={refresh} />}
        />
      ))}
    </List>
  );
}
