import {
    closestCenter,
    DndContext,
    KeyboardSensor,
    PointerSensor,
    useSensor,
    useSensors,
    type DragEndEvent,
} from "@dnd-kit/core";
import {
    SortableContext,
    sortableKeyboardCoordinates,
    verticalListSortingStrategy,
} from "@dnd-kit/sortable";
import { useState } from "react";
import { askUserToConfirm } from "../services/dialogService";
import type { CharacterField } from "../types/character";
import { moveItem } from "../utils/moveItem";
import { countApproximateTokens } from "../utils/tokenCounter";
import AutoGrowTextarea from "./AutoGrowTextarea";
import SortableFieldItem from "./SortableFieldItem";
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

    // Sensors are the ways a drag can start: with the mouse (a drag only
    // begins after the pointer moved 5 pixels, so a plain click on the handle
    // is not a drag) and with the keyboard.
    const sensors = useSensors(
        useSensor(PointerSensor, { activationConstraint: { distance: 5 } }),
        useSensor(KeyboardSensor, {
            coordinateGetter: sortableKeyboardCoordinates,
        }),
    );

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

    // Moving a field just means saving the list in a new order. The editor
    // saves automatically, and the Export tab reads the same list, so both
    // follow the new order with no extra work.
    function moveField(fromIndex: number, toIndex: number) {
        onFieldsChanged(moveItem(fields, fromIndex, toIndex));
    }

    // Called when the user lets go of a dragged field.
    function handleDragEnded(event: DragEndEvent) {
        const { active, over } = event;

        // "over" is null when the field was dropped outside of the list.
        if (over === null || active.id === over.id) {
            return;
        }

        const fromIndex = fields.findIndex((field) => field.key === active.id);
        const toIndex = fields.findIndex((field) => field.key === over.id);
        moveField(fromIndex, toIndex);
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

            <DndContext
                sensors={sensors}
                collisionDetection={closestCenter}
                onDragEnd={handleDragEnded}
            >
                <SortableContext
                    items={fields.map((field) => field.key)}
                    strategy={verticalListSortingStrategy}
                >
                    {fields.map((field, index) => (
                        <SortableFieldItem
                            key={field.key}
                            fieldKey={field.key}
                            isFirst={index === 0}
                            isLast={index === fields.length - 1}
                            onMoveUpClicked={() => moveField(index, index - 1)}
                            onMoveDownClicked={() =>
                                moveField(index, index + 1)
                            }
                        >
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
                                            count={countApproximateTokens(
                                                field.value,
                                            )}
                                        />
                                        <button
                                            className="button-secondary"
                                            onClick={() =>
                                                handleRemoveClicked(field)
                                            }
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
                                            count={countApproximateTokens(
                                                field.value,
                                            )}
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
                        </SortableFieldItem>
                    ))}
                </SortableContext>
            </DndContext>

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
