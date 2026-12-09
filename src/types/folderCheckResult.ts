// This describes the answer the Rust function sends back to the screen.
// It must match the 'FolderCheckResult' struct in src-tauri/src/lib.rs
export interface FolderCheckResult {
    // True when the folder exists and the app is allowed to write files into it
    isUsable: boolean;
    message: string;
}