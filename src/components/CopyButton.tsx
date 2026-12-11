import { useEffect, useState } from "react";
import { copyTextToClipboard } from "../services/clipboardService";

interface CopyButtonProps {
    textToCopy: string;
    label?: string;
    isDisabled?: boolean;
}

// After a click the button briefly says "Copied!" (or "Copy failed"),
// then goes back to its normal state
type CopyState = "idle" | "copied" | "failed";

function CopyButton({ textToCopy, label = "Copy", isDisabled = false }: CopyButtonProps) {
    const [copyState, setCopyState] = useState<CopyState>("idle");

    // Whenever the state leaves "idle", start a timer that sets it back.
    // The returned function cancels the timer if the button disappears first.
    useEffect(() => {
        if (copyState === "idle") {
            return;
        }

        const timerId = window.setTimeout(() => setCopyState("idle"), 1500);
        return () => window.clearTimeout(timerId);
    }, [copyState]);

    async function handleClicked() {
        const copyWorked = await copyTextToClipboard(textToCopy);
        setCopyState(copyWorked ? "copied" : "failed");
    }

    function getButtonText(): string {
        if (copyState === "copied") {
            return "Copied!";
        }
        if (copyState === "failed") {
            return "Copy failed";
        }
        return label;
    }

    return (
        <button className="button-secondary" onClick={handleClicked} disabled={isDisabled}>
            {getButtonText()}
        </button>
    )
}

export default CopyButton;