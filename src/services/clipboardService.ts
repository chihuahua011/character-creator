// Copies text to the clipboard

// Tries the modern way first. If the webview does not allow it, falls back
// to an older trick that works in more places. Returns true when copying worked.
export async function copyTextToClipboard(text: string): Promise<boolean> {
    try {
        await navigator.clipboard.writeText(text);
        return true;
    } catch (error) {
        console.warn("navigator.clipboard did not work, trying the fallback", error);
        return copyUsingHiddenTextArea(text);
    }
}

// The fallback: put the text in an invisible text box, select it, and ask the
// browser to copy the selection. document.execCommand is old and officially
// "deprecated", but it still works in every browser and is exactly what 
// we need when navigator.clipboard is not available
function copyUsingHiddenTextArea(text: string): boolean {
    const hiddenTextArea = document.createElement("textarea");
    hiddenTextArea.value = text;
    hiddenTextArea.style.position = "fixed";
    hiddenTextArea.style.opacity = "0";

    document.body.appendChild(hiddenTextArea);
    hiddenTextArea.select();

    let copySucceeded = false;
    try {
        copySucceeded = document.execCommand("copy");
    } catch (error) {
        console.warn("The fallback copy did not work either.", error);
    }

    document.body.removeChild(hiddenTextArea);
    return copySucceeded
}