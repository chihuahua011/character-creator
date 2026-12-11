// Talks to the window of the app itself.
import { getCurrentWindow } from "@tauri-apps/api/window";

// Calls `shouldCloseNow` whenever the user tries to close the window (the X
// button, Alt+F4, ...). The window only closes when it resolves to true.
// Resolves to a function that stops listening.
export async function listenForCloseRequests(
    shouldCloseNow: () => Promise<boolean>,
): Promise<() => void> {
    return await getCurrentWindow().onCloseRequested(async (closeEvent) => {
        // If deciding goes wrong, closing must still work. Otherwise a bug here
        // could make the app impossible to close.
        let canClose = true;
        try {
            canClose = await shouldCloseNow();
        } catch (error) {
            console.error(
                "Could not check for unsaved changes before closing.",
                error,
            );
        }

        if (!canClose) {
            closeEvent.preventDefault();
        }
    });
}
