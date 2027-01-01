import { showHUD, showToast, Toast } from "@raycast/api";
import { undoLayout } from "./cli";

export default async function UndoRestore() {
  try {
    await showHUD(await undoLayout());
  } catch (error) {
    await showToast({
      style: Toast.Style.Failure,
      title: "Couldn’t undo the last restore",
      message: error instanceof Error ? error.message : String(error),
    });
  }
}
