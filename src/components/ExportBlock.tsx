import type { ReactNode } from "react";
import { countApproximateTokens } from "../utils/tokenCounter";
import CopyButton from "./CopyButton";
import TokenCount from "./TokenCount";
import "./ExportBlock.scss";

interface ExportBlockProps {
    // Shown above the box. It's not part of the copied text
    title: string;
    // Exactly what the Copy button puts on the clipboard.
    textToCopy: string;
    // What the box shows. It can differ from textToCopy: a greeting shows
    // formatted markdown but copies the raw text
    children: ReactNode;
}

// A titled, read-only box with its own copy button
function ExportBlock({ title, textToCopy, children }: ExportBlockProps) {
    // The size of exactly what the Copy button puts on the clipboard.
    const tokenCount = countApproximateTokens(textToCopy);

    return (
        <section className="export-block">
            <header className="export-block__header">
                <h3 className="export-block__title">{title}</h3>
                <div className="export-block__actions">
                    {tokenCount > 0 && <TokenCount count={tokenCount} />}
                    <CopyButton textToCopy={textToCopy} isDisabled={textToCopy.trim() === ""} />
                </div>
            </header>

            {children}
        </section>
    )
}

export default ExportBlock;