// A "service" file holds the code that talks to the outside world
// (the operating system, the Rust side, saved settings).
// Keeping it out of the React components keeps the components easy to read.
import { invoke } from "@tauri-apps/api/core";
import { open } from "@tauri-apps/plugin-dialog";
import type { FolderCheckResult } from "../types/folderCheckResults";

// The name under which we remember the chosen folder between app launches
const SAVED_FOLDER_STORAGE_KEY = "charactersFolderPath";

// Returns the folder the user picked last time, or null on the first launch
export function loadSavedFolderPath(): string | null {
    return localStorage.getItem(SAVED_FOLDER_STORAGE_KEY);
}

export function saveFolderPath(folderPath:string): void {
    localStorage.setItem(SAVED_FOLDER_STORAGE_KEY, folderPath);
}

// Opens the operating system's "choose a folder" window.
// Returns the chosen path, or null if the user closed the window without choosing.
export async function askUserToPickFolder(): Promise<string | null> {
    const selectedFolderPath = await open ({
        directory: true,
        multiple: false,
        title: "Choose where your characters are saved",
    });

    return selectedFolderPath;
}

// Asks the Rust side whether the folder exists and can be written into.
// "check_characters_folder" is the name of the Rust function in lib.rs
export async function checkFolder(folderPath: string): Promise<FolderCheckResult> {
    return await invoke<FolderCheckResult>("check_characters_folder", {
        folderPath
    });
}