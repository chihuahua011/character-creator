use serde::Serialize;
use std::path::Path;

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

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    tauri::Builder::default()
        // Plugins add extra abilities. The dialog plugin gives us the
        // operating system's "choose a folder" window.
        .plugin(tauri_plugin_dialog::init())
        // Every command the screen is allowed to call must be listed here.
        .invoke_handler(tauri::generate_handler![check_characters_folder])
        .run(tauri::generate_context!())
        .expect("error while running tauri application");
}
