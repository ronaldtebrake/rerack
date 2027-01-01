import { execFile } from "node:child_process";

type SaveOptions = { overwrite?: boolean; tabs?: boolean };
export type LayoutInfo = {
  name: string;
  windows: number;
  apps: number;
  displays: number;
  tabs: boolean;
  tab_count: number;
  revision: string;
  unavailable: boolean;
};
export type AppInfo = { bundle: string; allowed: boolean; hidden: boolean; status: string };
type Frame = { x: number; y: number; w: number; h: number };
type Slot = { bundle: string; display: string; rect: Frame };
export type Preview = {
  name: string;
  moves: Slot[];
  unchanged: number;
  tab_count: number;
  revision: string;
  reopen: string[];
  skipped: string[];
  displays: { id: string; area: Frame }[];
};

// This boundary only translates the Blood CLI's exit statuses and JSON.
// Arguments stay separate, including names that resemble flags or subcommands.
export function createClient(binary: string) {
  function run(args: string[], allowPartial = false): Promise<string> {
    return new Promise((resolve, reject) => {
      execFile(binary, args, { encoding: "utf8", maxBuffer: 4 * 1024 * 1024 }, (err, stdout, stderr) => {
        if (!err || (err.code === 3 && allowPartial)) {
          resolve(stdout.trim());
          return;
        }
        if (err.code === "ENOENT" || err.code === "EACCES") {
          reject(new Error("The Rerack executable is missing or cannot run. Rebuild the extension."));
          return;
        }
        // Blood reports the specific app and remedy on stderr, followed by
        // placement counts on stdout for a partial restore or undo.
        const detail = err.code === 3 ? [stderr.trim(), stdout.trim()].filter(Boolean).join("\n") : stderr.trim();
        reject(new Error(detail.replace(/^rerack: /, "") || "Rerack could not complete the command."));
      });
    });
  }

  async function json<T>(args: string[], allowPartial = false): Promise<T> {
    const output = await run(args, allowPartial);
    return JSON.parse(output) as T;
  }

  return {
    listLayouts: () => json<LayoutInfo[]>(["list", "--json", "--details"]),
    listApps: () => json<AppInfo[]>(["apps", "--json"]),
    allowApp: (bundle: string) => run(["allow", "--", bundle]),
    protectLayout: (name: string) => run(["protect", "--", name]),
    saveLayout: (name: string, { overwrite, tabs }: SaveOptions = {}) =>
      run(["save", ...(overwrite ? ["--force"] : []), ...(tabs ? ["--tabs"] : []), "--", name]),
    restoreLayout: (name: string, confirmedRevision?: string) =>
      run(["restore", ...(confirmedRevision ? ["--tabs", "--revision", confirmedRevision] : []), "--", name]),
    previewLayout: (name: string) =>
      json<Preview>(["restore", "--dry-run", "--json", "--", name], true),
    undoLayout: () => run(["undo"]),
    deleteLayout: (name: string) => run(["delete", "--", name]),
  };
}
