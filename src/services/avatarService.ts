import { invoke } from "@tauri-apps/api/core";
import { open } from "@tauri-apps/plugin-dialog";

// Open the system's "choose a file" window, showing only pictures.
// Returns the chosen file's path, or null if the user cancelled.
export async function askUserToPickImage(): Promise<string | null> {
    return await open ({
        directory: false,
        multiple: false,
        title: "Choose an avatar image",
        filters: [{ name: "Images", extensions: ["png", "jpg", "jpeg", "webp"] }],
    });
}

// Copies the picked image into the character's folder (shrunk if needed).
// Returns the name of the new avatar file.
export async function importAvatarImage(
    charactersFolderPath: string,
    folderName: string,
    sourceImagePath: string,
): Promise<string> {
    return await invoke<string>("import_avatar_image", {
        charactersFolder: charactersFolderPath,
        folderName,
        sourceImagePath,
    });
}

// Returns the avatar file's raw bytes.
export async function readAvatarImage(
    charactersFolderPath: string,
    folderName: string,
    avatarFileName: string,
): Promise<ArrayBuffer> {
    return await invoke<ArrayBuffer>("read_avatar_image", {
        charactersFolder: charactersFolderPath,
        folderName,
        avatarFileName,
    });
}

export async function removeAvatarImage (
    charactersFolderPath: string,
    folderName: string,
    avatarFileName: string,
): Promise<void> {
    await invoke("remove_avatar_image", {
        charactersFolder: charactersFolderPath,
        folderName,
        avatarFileName,
    });
}

export async function copyAvatarImage (
    charactersFolderPath: string,
    sourceFolderName: string,
    targetFolderName: string,
    avatarFileName: string,
): Promise<void> {
    await invoke("copy_avatar_image", {
        charactersFolder: charactersFolderPath,
        sourceFolderName,
        targetFolderName,
        avatarFileName,
    });
}