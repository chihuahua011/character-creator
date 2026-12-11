import { useState } from "react";
import { askUserToConfirm } from "../services/dialogService";
import type { CharacterField } from "../types/character";
import { countApproximateTokens } from "../utils/tokenCounter";
import AutoGrowTextarea from "./AutoGrowTextarea";
import TokenCount from "./TokenCount";
import "./FieldSheetEditor.scss";

interface FieldSheetEditorProps {
    fields: CharacterField[];
    // Called with the complete new list whenever anything changes.
    onFieldsChanged: (newFields: CharacterField[]) => void;
}

// Shows one sheet (Personality or Context) as a list of labelled text boxes,
// and lets the user add, rename and remove custom fields.
// It works for any list of fields, which is why one component serves both sheets.
function FieldSheetEditor({ fields, onFieldsChanged }: FieldSheetEditorProps) {
    const [newFieldLabel, setNewFieldLabel] = useState("");

    const trimmedNewFieldLabel = newFieldLabel.trim();
    const labelAlreadyExists = fields.some(
        (field) =>
            field.label.toLowerCase() === trimmedNewFieldLabel.toLowerCase(),
    );
    const canAddField = trimmedNewFieldLabel !== "" && !labelAlreadyExists;

    // Adds up the estimated size of every field's text. reduce() walks through
    // the list and keeps a running total, which starts at 0.
    const sheetTokenCount = fields.reduce(
        (runningTotal, field) =>
            runningTotal + countApproximateTokens(field.value),
        0,
    );

    // We never modify the existing list. We build a new list where only the
    // field with the matching key is replaced by a changed copy of itself.
    function changeField(fieldKey: string, changes: Partial<CharacterField>) {
        onFieldsChanged(
            fields.map((field) =>
                field.key === fieldKey ? { ...field, ...changes } : field,
            ),
        );
    }

    async function handleRemoveClicked(fieldToRemove: CharacterField) {
        // Only ask for confirmation when there is text that would be lost.
        if (fieldToRemove.value.trim() !== "") {
            const userConfirmed = await askUserToConfirm(
                `Remove the field "${fieldToRemove.label}" and the text in it?`,
            );
            if (!userConfirmed) {
                return;
            }
        }

        onFieldsChanged(
            fields.filter((field) => field.key !== fieldToRemove.key),
        );
    }

    function handleAddClicked() {
        if (!canAddField) {
            return;
        }

        const newField: CharacterField = {
            // randomUUID makes a unique identifier, so two custom fields never clash.
            key: `custom-${crypto.randomUUID()}`,
            label: trimmedNewFieldLabel,
            value: "",
            isCustom: true,
        };

        onFieldsChanged([...fields, newField]);
        setNewFieldLabel("");
    }

    return (
        <div className="field-sheet">
            <p className="field-sheet__total">
                <TokenCount label="This sheet:" count={sheetTokenCount} />
            </p>

            {fields.map((field) => (
                <section className="field-sheet__field" key={field.key}>
                    <div className="field-sheet__field-header">
                        {field.isCustom ? (
                            <>
                                <input
                                    className="field-sheet__label-input"
                                    type="text"
                                    value={field.label}
                                    aria-label="Field name"
                                    onChange={(event) =>
                                        changeField(field.key, {
                                            label: event.target.value,
                                        })
                                    }
                                />
                                <TokenCount
                                    count={countApproximateTokens(field.value)}
                                />
                                <button
                                    className="button-secondary"
                                    onClick={() => handleRemoveClicked(field)}
                                >
                                    Remove
                                </button>
                            </>
                        ) : (
                            <>
                                <h3 className="field-sheet__label">
                                    {field.label}
                                </h3>
                                <TokenCount
                                    count={countApproximateTokens(field.value)}
                                />
                            </>
                        )}
                    </div>

                    <AutoGrowTextarea
                        value={field.value}
                        accessibleLabel={field.label}
                        onValueChanged={(newValue) =>
                            changeField(field.key, { value: newValue })
                        }
                    />
                </section>
            ))}

            <div className="field-sheet__add-field">
                <input
                    className="field-sheet__label-input"
                    type="text"
                    value={newFieldLabel}
                    placeholder="Add a custom field, e.g. Fears"
                    onChange={(event) => setNewFieldLabel(event.target.value)}
                    onKeyDown={(event) => {
                        if (event.key === "Enter") {
                            handleAddClicked();
                        }
                    }}
                />
                <button onClick={handleAddClicked} disabled={!canAddField}>
                    Add field
                </button>
            </div>

            {labelAlreadyExists && trimmedNewFieldLabel !== "" && (
                <p className="field-sheet__hint">
                    A field with this name already exists.
                </p>
            )}
        </div>
    );
}

export default FieldSheetEditor;
