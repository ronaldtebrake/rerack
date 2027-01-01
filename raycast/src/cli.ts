import { environment } from "@raycast/api";
import { join } from "node:path";
import { createClient } from "./bridge";

export const {
  listLayouts, listApps, allowApp, saveLayout,
  restoreLayout, previewLayout, undoLayout, deleteLayout, protectLayout,
} = createClient(join(environment.assetsPath, "rerack"));
