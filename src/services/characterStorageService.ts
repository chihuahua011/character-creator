// Reads and writes character files by calling the Rust side
import { invoke } from "@tauri-apps/api/core";
import type { Character, LoadedCharacter } from "../types/character";
import { sanitizeAvatarCrop } from "../utils/avatarCrop";

// What the Rust function hands back for each character folder it finds.
interface LoadedCharacterFile {
    folderName: string;
    jsonText: string;
}

// Parsed JSON can be anything, so before trusting it we check that the
// most important parts are there. (The "value is Character" in the first line
// tells TypeScript: if this returns true, treat the value as a Character.)
function looksLikeCharacter(value: unknown): value is Character {
    if (typeof value !== "object" || value === null) {
        return false;
    }

    const candidate = value as Partial<Character>;

    return (
        typeof candidate.name === "string" &&
        Array.isArray(candidate.personalityFields) &&
        Array.isArray(candidate.contextFields) &&
        Array.isArray(candidate.greetings) &&
        Array.isArray(candidate.tags)
    );
}

export async function loadAllCharacters(
    charactersFolderPath: string,
): Promise<LoadedCharacter[]> {
    const characterFiles = await invoke<LoadedCharacterFile[]>(
        "load_character_files",
        {
            charactersFolder: charactersFolderPath,
        },
    );

    const loadedCharacters: LoadedCharacter[] = [];

    for (const characterFile of characterFiles) {
        try {
            const parsedJson: unknown = JSON.parse(characterFile.jsonText);

            if (looksLikeCharacter(parsedJson)) {
                loadedCharacters.push({
                    folderName: characterFile.folderName,
                    // Files saved before avatars existed have no avatarFileName at all.
                    // The "?? null" gives them the "no avatar" value.
                    character: {
                        ...parsedJson,
                        avatarFileName: parsedJson.avatarFileName ?? null,
                        // Files from before avatar crops existed have none.
                        avatarCrop: sanitizeAvatarCrop(parsedJson.avatarCrop),
                    },
                });
            } else {
                console.warn(
                    `Skipping "${characterFile.folderName}": it is not a valid character file.`,
                );
            }
        } catch (error) {
            // One broken file should not stop all the other characters from loading.
            console.warn(
                `Skipping "${characterFile.folderName}": its JSON is broken.`,
                error,
            );
        }
    }

    // Alphabetical, ignoring upper/lower case.
    loadedCharacters.sort((first, second) =>
        first.character.name.localeCompare(second.character.name),
    );

    return loadedCharacters;
}

export async function saveCharacter(
    charactersFolderPath: string,
    folderName: string,
    character: Character,
): Promise<void> {
    // The 2 makes the file indented, so it is pleasant to read and edit by hand.
    const jsonText = JSON.stringify(character, null, 2);

    await invoke("save_character_file", {
        charactersFolder: charactersFolderPath,
        folderName,
        jsonText,
    });
}

export async function deleteCharacterFolder(
    charactersFolderPath: string,
    folderName: string,
): Promise<void> {
    await invoke("delete_character_folder", {
        charactersFolder: charactersFolderPath,
        folderName,
    });
}
// Moves a character's folder to a new name. The files inside stay untouched.
export async function renameCharacterFolder(
    charactersFolderPath: string,
    oldFolderName: string,
    newFolderName: string,
): Promise<void> {
    await invoke("rename_character_folder", {
        charactersFolder: charactersFolderPath,
        oldFolderName,
        newFolderName,
    });
}
