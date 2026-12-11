import { useState } from "react";
import { useSettings } from "../contexts/SettingsContext";
import { askUserToConfirm } from "../services/dialogService";
import type { Greeting } from "../types/character";
import { countApproximateTokens } from "../utils/tokenCounter";
import AutoGrowTextarea from "./AutoGrowTextarea";
import MarkdownPreview from "./MarkdownPreview";
import TokenCount from "./TokenCount";
import "./GreetingsEditor.scss";

interface GreetingsEditorProps {
    greetings: Greeting[];
    // Called with the complete new list whenever anything changes.
    onGreetingsChanged: (newGreetings: Greeting[]) => void;
}

// Lets the user write several first messages ("greetings") for a character,
// each with a markdown editor on the left and a live preview on the right.
// Exactly one greeting is marked as the default one.
function GreetingsEditor({
    greetings,
    onGreetingsChanged,
}: GreetingsEditorProps) {
    const { confirmBeforeDeleting } = useSettings();
    const [selectedGreetingId, setSelectedGreetingId] = useState<string | null>(
        null,
    );

    // If nothing is selected yet (or the selected one was deleted), fall back to
    // the first greeting. "?? null" means: if there is no greeting at all, use null.
    const selectedGreeting =
        greetings.find((greeting) => greeting.id === selectedGreetingId) ??
        greetings[0] ??
        null;

    function changeGreeting(greetingId: string, changes: Partial<Greeting>) {
        onGreetingsChanged(
            greetings.map((greeting) =>
                greeting.id === greetingId
                    ? { ...greeting, ...changes }
                    : greeting,
            ),
        );
    }

    function handleAddClicked() {
        const newGreeting: Greeting = {
            id: crypto.randomUUID(),
            title: `Greeting ${greetings.length + 1}`,
            text: "",
            // The very first greeting automatically becomes the default.
            isDefault: greetings.length === 0,
        };

        onGreetingsChanged([...greetings, newGreeting]);
        setSelectedGreetingId(newGreeting.id);
    }

    function handleSetDefaultClicked(greetingId: string) {
        // Exactly one greeting is the default: true for the chosen one, false for the rest.
        onGreetingsChanged(
            greetings.map((greeting) => ({
                ...greeting,
                isDefault: greeting.id === greetingId,
            })),
        );
    }

    async function handleDeleteClicked(greetingToDelete: Greeting) {
        if (confirmBeforeDeleting && greetingToDelete.text.trim() !== "") {
            const userConfirmed = await askUserToConfirm(
                `Delete "${greetingToDelete.title}" and its text?`,
            );
            if (!userConfirmed) {
                return;
            }
        }

        const remainingGreetings = greetings.filter(
            (greeting) => greeting.id !== greetingToDelete.id,
        );

        // If the default greeting was deleted, the first remaining one takes over.
        const stillHasDefault = remainingGreetings.some(
            (greeting) => greeting.isDefault,
        );
        const greetingsWithDefault =
            stillHasDefault || remainingGreetings.length === 0
                ? remainingGreetings
                : remainingGreetings.map((greeting, position) =>
                      position === 0
                          ? { ...greeting, isDefault: true }
                          : greeting,
                  );

        onGreetingsChanged(greetingsWithDefault);
        setSelectedGreetingId(greetingsWithDefault[0]?.id ?? null);
    }

    return (
        <div className="greetings-editor">
            <div className="greetings-editor__chips">
                {greetings.map((greeting) => {
                    const isSelected = greeting.id === selectedGreeting?.id;
                    const chipLabel = greeting.title.trim() || "(untitled)";

                    return (
                        <button
                            key={greeting.id}
                            className={
                                isSelected
                                    ? "greetings-editor__chip greetings-editor__chip--selected"
                                    : "greetings-editor__chip"
                            }
                            onClick={() => setSelectedGreetingId(greeting.id)}
                        >
                            {greeting.isDefault ? "★ " : ""}
                            {chipLabel}
                        </button>
                    );
                })}

                <button className="button-secondary" onClick={handleAddClicked}>
                    + Add greeting
                </button>
            </div>

            {selectedGreeting === null ? (
                <p className="greetings-editor__empty">
                    No first messages yet. A greeting is the message your
                    character opens the roleplay with.
                </p>
            ) : (
                // key makes React start fresh when you switch greetings, so the text
                // box never briefly shows the previous greeting's size or content.
                <div
                    key={selectedGreeting.id}
                    className="greetings-editor__selected"
                >
                    <div className="greetings-editor__header">
                        <input
                            className="greetings-editor__title-input"
                            type="text"
                            value={selectedGreeting.title}
                            aria-label="Greeting title"
                            onChange={(event) =>
                                changeGreeting(selectedGreeting.id, {
                                    title: event.target.value,
                                })
                            }
                        />

                        {selectedGreeting.isDefault ? (
                            <span className="greetings-editor__default-badge">
                                ★ Default
                            </span>
                        ) : (
                            <button
                                className="button-secondary"
                                onClick={() =>
                                    handleSetDefaultClicked(selectedGreeting.id)
                                }
                            >
                                Set as default
                            </button>
                        )}

                        <button
                            className="button-danger"
                            onClick={() =>
                                handleDeleteClicked(selectedGreeting)
                            }
                        >
                            Delete
                        </button>
                    </div>

                    <div className="greetings-editor__body">
                        <div>
                            <div className="greetings-editor__column-header">
                                <h3 className="greetings-editor__column-title">
                                    Write (markdown)
                                </h3>
                                <TokenCount
                                    count={countApproximateTokens(
                                        selectedGreeting.text,
                                    )}
                                />
                            </div>
                            <AutoGrowTextarea
                                value={selectedGreeting.text}
                                accessibleLabel="Greeting text"
                                placeholder={
                                    '*She looks up from her book.* "Oh, hello there."'
                                }
                                minimumRows={10}
                                onValueChanged={(newText) =>
                                    changeGreeting(selectedGreeting.id, {
                                        text: newText,
                                    })
                                }
                            />
                        </div>

                        <div>
                            <div className="greetings-editor__column-header">
                                <h3 className="greetings-editor__column-title">
                                    Preview
                                </h3>
                            </div>
                            <MarkdownPreview
                                markdownText={selectedGreeting.text}
                            />
                        </div>
                    </div>

                    <p className="greetings-editor__tip">
                        Tip: *italic*, **bold**, &gt; quote. A single line break
                        is kept as a line break.
                    </p>
                </div>
            )}
        </div>
    );
}

export default GreetingsEditor;
