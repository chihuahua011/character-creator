use serde::Serialize;
use std::fs;
use std::path::Path;

// Every character lives in its own folder and keeps its data in a file with this name.
const CHARACTER_FILE_NAME: &str = "character.json";

// The answer we send back to the screen (the TypeScript side).
// `rename_all = "camelCase"` turns `is_usable` into `isUsable`, because Rust
// names things with underscores while JavaScript uses camelCase.
#[derive(Serialize)]
#[serde(rename_all = "camelCase")]
struct FolderCheckResult {
    is_usable: bool,
    message: String,
}

// `#[tauri::command]` makes this function callable from TypeScript with
// invoke("check_characters_folder", { folderPath }).
// Tauri turns the JavaScript name `folderPath` into the Rust name `folder_path`.
#[tauri::command]
fn check_characters_folder(folder_path: String) -> FolderCheckResult {
    let folder = Path::new(&folder_path);

    if !folder.exists() {
        return FolderCheckResult {
            is_usable: false,
            message: "This folder does not exist.".to_string(),
        };
    }

    if !folder.is_dir() {
        return FolderCheckResult {
            is_usable: false,
            message: "This path is a file, not a folder.".to_string(),
        };
    }

    // The most reliable way to learn whether we may write here is to try it:
    // create a tiny test file and delete it again straight away.
    let test_file_path = folder.join(".character-creator-write-test");

    match std::fs::write(&test_file_path, b"test") {
        Ok(()) => {
            // `let _ =` means "I know this can fail and I choose to ignore it".
            let _ = std::fs::remove_file(&test_file_path);
            FolderCheckResult {
                is_usable: true,
                message: "Folder is ready to use.".to_string(),
            }
        }
        Err(error) => FolderCheckResult {
            is_usable: false,
            message: format!("The app cannot write to this folder: {error}"),
        },
    }
}

// One character folder we found, handed to the screen as raw text.
// The screen (TypeScript) is the one that understands what the JSON means.
#[derive(Serialize)]
#[serde(rename_all = "camelCase")]
struct LoadedCharacterFile {
    folder_name: String,
    json_text: String,
}

// The screen sends us folder names, and we use them to build file paths.
// Without this check, a name like "../../important-stuff" could make us read
// or delete files outside the characters folder. We accept a plain name only.
fn is_safe_folder_name(folder_name: &str) -> bool {
    !folder_name.is_empty()
        && folder_name != "."
        && folder_name != ".."
        && !folder_name.contains('/')
        && !folder_name.contains('\\')
}

// Functions that can fail return `Result<GoodValue, ErrorText>`.
// `Ok(...)` means success. `Err(...)` becomes an error message on the screen.
#[tauri::command]
fn load_character_files(characters_folder: String) ->
Result<Vec<LoadedCharacterFile>, String> {
    let entries = fs::read_dir(&characters_folder)
        .map_err(|error| format!("Could not read the characters folder: {error}"))?;

    let mut loaded_files = Vec::new();

    for entry in entries {
        let Ok(entry) = entry else { continue };

        let character_file_path = entry.path().join(CHARACTER_FILE_NAME);
        if !character_file_path.is_file() {
            continue; // not a character folder so ignore it
        }

        let Ok(json_text) = fs::read_to_string(&character_file_path)
        else {
            continue;
        };

        loaded_files.push(LoadedCharacterFile {
            folder_name: entry.file_name().to_string_lossy().to_string(),
            json_text
        });
    }

    Ok(loaded_files)
}

#[tauri::command]
fn save_character_file(
    characters_folder: String,
    folder_name: String,
    json_text: String,
) -> Result<(), String> {
    if !is_safe_folder_name(&folder_name) {
        return Err("That is not a valid folder name.".to_string());
    }

    let character_folder = Path::new(&characters_folder).join(&folder_name);
    fs::create_dir_all(&character_folder)
        .map_err(|error| format!("Could not create the character folder: {error}"))?;

    // Write to a temporary file first, then rename it over the real one.
    // If the app crashes halfway through writing, the old file is still intact
    // instead of being left half-written.
    let temporary_file_path = character_folder.join("character.json.tmp");
    let final_file_path = character_folder.join(CHARACTER_FILE_NAME);

    fs::write(&temporary_file_path, json_text)
        .map_err(|error| format!("Could not write the character file: {error}"))?;
    fs::rename(&temporary_file_path, &final_file_path)
        .map_err(|error| format!("Could not finish saving the character file: {error}"))?;

    Ok(())
}

#[tauri::command]
fn delete_character_folder(characters_folder: String, folder_name: String) -> Result<(), String> {
    if !is_safe_folder_name(&folder_name) {
        return Err("That is not a valid folder name.".to_string());
    }

    let character_folder = Path::new(&characters_folder).join(&folder_name);

    // Second safety net: only delete folders that really are characters.
    // This keeps a bug elsewhere from wiping an unrelated folder.
    if !character_folder.join(CHARACTER_FILE_NAME).is_file() {
        return Err("This folder does not contain a character.".to_string());
    }

    fs::remove_dir_all(&character_folder)
        .map_err(|error| format!("Could not delete the character folder: {error}"))
}

#[tauri::command]
fn rename_character_folder(
    characters_folder: String,
    old_folder_name: String,
    new_folder_name: String,
) -> Result<(), String> {
    if !is_safe_folder_name(&old_folder_name) || !is_safe_folder_name(&new_folder_name) {
        return Err("That is not a valid folder name.".to_string());
    }

    let characters_folder_path = Path::new(&characters_folder);
    let old_folder_path = characters_folder_path.join(&old_folder_name);
    let new_folder_path = characters_folder_path.join(&new_folder_name);

    // Only rename folders that really are characters.
    if !old_folder_path.join(CHARACTER_FILE_NAME).is_file() {
        return Err("The character folder to rename was not found.".to_string());
    }

    // Never overwrite another folder that happens to have the wanted name.
    if new_folder_path.exists() {
        return Err("A folder with that name already exists.".to_string());
    }

    fs::rename(&old_folder_path, &new_folder_path)
        .map_err(|error| format!("Could not rename the character folder: {error}"))
}

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    tauri::Builder::default()
        // Plugins add extra abilities. The dialog plugin gives us the
        // operating system's "choose a folder" window.
        .plugin(tauri_plugin_dialog::init())
        // Every command the screen is allowed to call must be listed here.
        .invoke_handler(tauri::generate_handler![
            check_characters_folder,
            load_character_files,
            save_character_file,
            delete_character_folder,
            rename_character_folder
        ])
        .run(tauri::generate_context!())
        .expect("error while running tauri application");
}
