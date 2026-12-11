import { ask, message } from "@tauri-apps/plugin-dialog";

// Shows a yes/no window. Resolves to true if the user clicked "Yes".
// (The browser's built-in window.confirm is unreliable inside Tauri.)
export async function askUserToConfirm(question: string): Promise<boolean> {
  return await ask(question, { title: "Please confirm", kind: "warning" });
}

export type UnsavedChangesChoice = "save" | "discard" | "cancel";

// Asked when the window is closed while characters still have unsaved changes.
// Shows at most five names, so the window never grows too tall.
export async function askWhatToDoWithUnsavedChanges(
  characterNames: string[],
): Promise<UnsavedChangesChoice> {
  const SAVE_LABEL = "Save";
  const DISCARD_LABEL = "Don't save";
  const CANCEL_LABEL = "Cancel";

  const shownNames = characterNames.slice(0, 5).map((name) => `• ${name || "(unnamed)"}`);
  if (characterNames.length > 5) {
    shownNames.push(`and ${characterNames.length - 5} more`);
  }

  // message() resolves to the label of the button that was clicked.
  const clickedLabel = await message(
    `These characters have changes that are not saved yet:\n\n${shownNames.join("\n")}`,
    {
      title: "Unsaved changes",
      kind: "warning",
      buttons: { yes: SAVE_LABEL, no: DISCARD_LABEL, cancel: CANCEL_LABEL },
    },
  );

  if (clickedLabel === SAVE_LABEL) {
    return "save";
  }
  if (clickedLabel === DISCARD_LABEL) {
    return "discard";
  }
  // Cancel, or closing the question window, keeps the app open: the safe answer.
  return "cancel";
}
