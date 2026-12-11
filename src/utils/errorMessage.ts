// Turns the raw errors of the system into sentences a person can understand.
import type { AppError } from "../types/appError";

// Pulls the text out of whatever was thrown. Errors from the Rust side arrive
// as plain text, errors from JavaScript are Error objects.
function getErrorText(error: unknown): string {
    const rawText = error instanceof Error ? error.message : String(error);

    // "Error: something" becomes "something".
    return rawText.replace(/^Error:\s*/, "").trim();
}

// A short explanation of the most common causes, or "" when we do not know.
// The system words are in English whatever the language of the computer,
// except for the error numbers, which is why both are checked.
function explainLikelyCause(errorText: string): string {
    const lowerCaseText = errorText.toLowerCase();

    if (
        lowerCaseText.includes("permission denied") ||
        lowerCaseText.includes("os error 13")
    ) {
        return "The app is not allowed to write there. Check the permissions of the folder.";
    }

    if (
        lowerCaseText.includes("no space left") ||
        lowerCaseText.includes("os error 28")
    ) {
        return "The disk is full.";
    }

    if (
        lowerCaseText.includes("read-only") ||
        lowerCaseText.includes("os error 30")
    ) {
        return "The folder is read-only.";
    }

    if (
        lowerCaseText.includes("no such file or directory") ||
        lowerCaseText.includes("os error 2)") ||
        lowerCaseText.includes("was not found")
    ) {
        return "The folder or file could not be found. Was it moved, renamed or on a drive that is not connected?";
    }

    if (lowerCaseText.includes("already exists")) {
        return "Something with that name already exists.";
    }

    return "";
}

// Builds the error shown on screen.
// buildError("save", 'Could not save "Aria"', error)
export function buildError(
    topic: string,
    whatWasHappening: string,
    error: unknown,
): AppError {
    const errorText = getErrorText(error);
    const likelyCause = explainLikelyCause(errorText);

    return {
        topic,
        message:
            likelyCause === ""
                ? `${whatWasHappening}.`
                : `${whatWasHappening}. ${likelyCause}`,
        detail: errorText,
    };
}
