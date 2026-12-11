use serde::Serialize;
use std::fs;
use std::path::{Path, PathBuf};

// Every character lives in its own folder and keeps its data in a file with this name.
const CHARACTER_FILE_NAME: &str = "character.json";

// The settings of the app are kept in a file with this name.
const SETTINGS_FILE_NAME: &str = "settings.json";

// Avatars are shrunk so that neither side is longer than this many pixels.
const AVATAR_MAX_SIDE_IN_PIXELS: u32 = 512;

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

// Finds the folder of an existing character, or explains why it cannot.
fn find_character_folder(characters_folder: &str, folder_name: &str) -> Result<PathBuf, String> {
    if !is_safe_folder_name(folder_name) {
        return Err("That is not a valid folder name.".to_string());
    }

    let character_folder = Path::new(characters_folder).join(folder_name);
    if !character_folder.join(CHARACTER_FILE_NAME).is_file() {
        return Err("This folder does not contain a character.".to_string());
    }

    Ok(character_folder)
}

// Avatar files are always called "avatar-<number>.webp". Checking the name
// keeps the screen from asking us to read or delete any other file.
fn is_safe_avatar_file_name(file_name: &str) -> bool {
    is_safe_folder_name(file_name) && file_name.starts_with("avatar-") && file_name.ends_with(".webp")
}

// Deletes every avatar file in a character folder.
fn delete_avatar_files(character_folder: &Path) {
    let Ok(entries) = fs::read_dir(character_folder) else {
        return;
    };

    // `.flatten()` skips the entries that could not be read.
    for entry in entries.flatten() {
        let file_name = entry.file_name().to_string_lossy().to_string();
        if is_safe_avatar_file_name(&file_name) {
            let _ = fs::remove_file(entry.path());
        }
    }
}

// Takes the image the user picked, shrinks it if it is large, and stores it
// inside the character's folder. Returns the name of the new avatar file.
#[tauri::command]
fn import_avatar_image(
    characters_folder: String,
    folder_name: String,
    source_image_path: String,
) -> Result<String, String> {
    let character_folder = find_character_folder(&characters_folder, &folder_name)?;

    let source_image = image::open(&source_image_path)
        .map_err(|error| format!("Could not open the image: {error}"))?;

    // Only ever shrink. A small image stays as it is instead of becoming blurry.
    let is_too_large = source_image.width() > AVATAR_MAX_SIDE_IN_PIXELS
        || source_image.height() > AVATAR_MAX_SIDE_IN_PIXELS;
    let avatar_image = if is_too_large {
        source_image.thumbnail(AVATAR_MAX_SIDE_IN_PIXELS, AVATAR_MAX_SIDE_IN_PIXELS)
    } else {
        source_image
    };

    // The current time in milliseconds makes every avatar file name different.
    // That way the screen notices a changed avatar instead of showing a cached one.
    let milliseconds_since_1970 = std::time::SystemTime::now()
        .duration_since(std::time::UNIX_EPOCH)
        .map(|duration| duration.as_millis())
        .unwrap_or(0);
    let avatar_file_name = format!("avatar-{milliseconds_since_1970}.webp");

    // The image opened successfully, so it is now safe to remove the old avatar.
    delete_avatar_files(&character_folder);

    avatar_image
        .save(character_folder.join(&avatar_file_name))
        .map_err(|error| format!("Could not save the avatar: {error}"))?;

    Ok(avatar_file_name)
}

// Sends the raw bytes of an avatar file to the screen, which turns them into a picture.
// `tauri::ipc::Response` sends bytes directly instead of as a slow list of numbers.
#[tauri::command]
fn read_avatar_image(
    characters_folder: String,
    folder_name: String,
    avatar_file_name: String,
) -> Result<tauri::ipc::Response, String> {
    let character_folder = find_character_folder(&characters_folder, &folder_name)?;

    if !is_safe_avatar_file_name(&avatar_file_name) {
        return Err("That is not a valid avatar file name.".to_string());
    }

    let image_bytes = fs::read(character_folder.join(&avatar_file_name))
        .map_err(|error| format!("Could not read the avatar: {error}"))?;

    Ok(tauri::ipc::Response::new(image_bytes))
}

#[tauri::command]
fn remove_avatar_image(
    characters_folder: String,
    folder_name: String,
    avatar_file_name: String,
) -> Result<(), String> {
    let character_folder = find_character_folder(&characters_folder, &folder_name)?;

    if !is_safe_avatar_file_name(&avatar_file_name) {
        return Err("That is not a valid avatar file name.".to_string());
    }

    // A file that is already gone is fine: the goal ("no avatar") is reached.
    match fs::remove_file(character_folder.join(&avatar_file_name)) {
        Ok(()) => Ok(()),
        Err(error) if error.kind() == std::io::ErrorKind::NotFound => Ok(()),
        Err(error) => Err(format!("Could not remove the avatar: {error}")),
    }
}

// Used when duplicating a character: copies the avatar into the new folder.
#[tauri::command]
fn copy_avatar_image(
    characters_folder: String,
    source_folder_name: String,
    target_folder_name: String,
    avatar_file_name: String,
) -> Result<(), String> {
    let source_folder = find_character_folder(&characters_folder, &source_folder_name)?;
    let target_folder = find_character_folder(&characters_folder, &target_folder_name)?;

    if !is_safe_avatar_file_name(&avatar_file_name) {
        return Err("That is not a valid avatar file name.".to_string());
    }

    fs::copy(source_folder.join(&avatar_file_name), target_folder.join(&avatar_file_name))
        .map(|_bytes_copied| ())
        .map_err(|error| format!("Could not copy the avatar: {error}"))
}

// Reads settings.json from a folder. `Option` means "there may be nothing":
// `Some(text)` when the file exists, `None` when it does not (a normal case
// on the first launch, so it is not an error).
#[tauri::command]
fn read_settings_file(settings_folder: String) -> Result<Option<String>, String> {
    let settings_file_path = Path::new(&settings_folder).join(SETTINGS_FILE_NAME);

    match fs::read_to_string(&settings_file_path) {
        Ok(text) => Ok(Some(text)),
        Err(error) if error.kind() == std::io::ErrorKind::NotFound => Ok(None),
        Err(error) => Err(format!("Could not read the settings file: {error}")),
    }
}

// Writes settings.json. Same safe approach as saving a character: write a
// temporary file first, then rename it over the real one.
#[tauri::command]
fn write_settings_file(settings_folder: String, json_text: String) -> Result<(), String> {
    let settings_folder_path = Path::new(&settings_folder);
    let temporary_file_path = settings_folder_path.join("settings.json.tmp");
    let final_file_path = settings_folder_path.join(SETTINGS_FILE_NAME);

    fs::write(&temporary_file_path, json_text)
        .map_err(|error| format!("Could not write the settings file: {error}"))?;
    fs::rename(&temporary_file_path, &final_file_path)
        .map_err(|error| format!("Could not finish saving the settings file: {error}"))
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
            rename_character_folder,
            import_avatar_image,
            read_avatar_image,
            remove_avatar_image,
            copy_avatar_image,
            read_settings_file,
            write_settings_file
        ])
        .run(tauri::generate_context!())
        .expect("error while running tauri application");
}
