import { useState } from "react";
import { useSettings } from "../contexts/SettingsContext";
import { ExportFormat, formatContextSheet, formatEverything, formatPersonalitySheet, getFilledGreetings } from "../utils/exportFormatters";
import type { Character } from "../types/character";
import { countApproximateTokens } from "../utils/tokenCounter";
import CopyButton from "./CopyButton";
import ExportBlock from "./ExportBlock";
import MarkdownPreview from "./MarkdownPreview";
import TokenCount from "./TokenCount";
import "./ExportPanel.scss";

interface ExportPanelProps {
    character: Character;
}

// The Export tab: shows the character as a text that can be copied
// Nothing is saved here. Everything is worked out from the character on every
// render, so it always matches what is in the other tabs
function ExportPanel({ character }: ExportPanelProps) {
    // The tab opens in the format chosen in the settings.
    const { defaultExportFormat } = useSettings();
    const [exportFormat, setExportFormat] = useState<ExportFormat>(defaultExportFormat);

    const personalityText = formatPersonalitySheet(character, exportFormat);
    const contextText = formatContextSheet(character, exportFormat);
    const everythingText = formatEverything(character, exportFormat);
    const filledGreetings = getFilledGreetings(character);

    // Estimated sizes of the text that gets copied (so they include the
    // [Headers] or the JSON punctuation).
    const sheetsTokenCount =
        countApproximateTokens(personalityText) + countApproximateTokens(contextText);
    const everythingTokenCount = countApproximateTokens(everythingText);

    function getFormatButtonClassName(format: ExportFormat): string {
        return format === exportFormat
            ? "export-panel__format-button export-panel__format-button--active"
            : "export-panel__format-button"
    }

    // The box of a sheet: its text, or a note when it has nothing to show
    function renderTextOrEmptyNote(text: string) {
        if (text === "") {
            return <p className="export-block__empty">Nothing here yet.</p>;
        }

        return <pre className="export-block__text">{text}</pre>;
    }

    return (
        <div className="export-panel">
            <div className="export-panel__toolbar">
                <div className="export-panel__format-switch">
                    <button
                        className={getFormatButtonClassName("plain-text")}
                        onClick={() => setExportFormat("plain-text")}
                    >
                        Plain text
                    </button>
                    <button
                        className={getFormatButtonClassName("json")}
                        onClick={() => setExportFormat("json")}
                    >
                        JSON
                    </button>
                </div>

                <CopyButton
                    label="Copy everything"
                    textToCopy={everythingText}
                    isDisabled={everythingText === ""}
                />
            </div>

            <div className="export-panel__notes">
                <p className="export-panel__hint">
                    Empty fields are left out. Greetings are always copied as the raw markdown you typed.
                    Token counts are estimates of the text that is copied.
                </p>
                <p className="export-panel__stats">
                    <TokenCount label="Personality + Context:" count={sheetsTokenCount} />
                    {" · "}
                    <TokenCount label="Everything:" count={everythingTokenCount} />
                </p>
            </div>

            <ExportBlock title="Personality sheet" textToCopy={personalityText}>
                {renderTextOrEmptyNote(personalityText)}
            </ExportBlock>

            <ExportBlock title="Context sheet" textToCopy={contextText}>
                {renderTextOrEmptyNote(contextText)}
            </ExportBlock>

            <div className="export-panel__greetings">
                <h2 className="export-panel__section-title">First messages</h2>

                {filledGreetings.length === 0 && (
                    <p className="export-block__empty">Nothing here yet.</p>
                )}

                {filledGreetings.map((greeting) => (
                    // Shows the formatted markdown, but copies the raw text.
                    <ExportBlock
                        key={greeting.id}
                        title={`${greeting.isDefault ? "★ " : ""}${greeting.title.trim() || "(untitled)"}`}
                        textToCopy={greeting.text}
                    >
                        <MarkdownPreview markdownText={greeting.text} />
                    </ExportBlock>
                ))}
            </div>
        </div>
    )
}

export default ExportPanel;