import { ask } from "@tauri-apps/plugin-dialog";

// Shows a yes/no window. Resolves to true if the user clicked "Yes".
// (The browser's built-in window.confirm is unreliable inside Tauri.)
export async function askUserToConfirm(question: string): Promise<boolean> {
  return await ask(question, { title: "Please confirm", kind: "warning" });
}