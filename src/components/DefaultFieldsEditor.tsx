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
import type { DefaultFieldDefinition } from "../types/appSettings";
import { moveItem } from "../utils/moveItem";
import FieldLabelInput from "./FieldLabelInput";
import SortableFieldItem from "./SortableFieldItem";
import "./DefaultFieldsEditor.scss";

interface DefaultFieldsEditorProps {
    // "Personality sheet" or "Context sheet".
    title: string;
    fields: DefaultFieldDefinition[];
    // Called with the complete new list whenever anything changes.
    onFieldsChanged: (newFields: DefaultFieldDefinition[]) => void;
}

// Edits the list of fields that new characters start with: rename, reorder,
// remove and add. It looks like the field list of a character, but without
// the text boxes. It does not save anything itself: the settings page keeps
// the changes in its draft until the user presses "Save settings".
function DefaultFieldsEditor({
    title,
    fields,
    onFieldsChanged,
}: DefaultFieldsEditorProps) {
    const [newFieldLabel, setNewFieldLabel] = useState("");

    // The same drag-and-drop set-up as the field list of a character.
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

    function renameField(fieldKey: string, newLabel: string) {
        onFieldsChanged(
            fields.map((field) =>
                field.key === fieldKey ? { ...field, label: newLabel } : field,
            ),
        );
    }

    function removeField(fieldKey: string) {
        onFieldsChanged(fields.filter((field) => field.key !== fieldKey));
    }

    function moveField(fromIndex: number, toIndex: number) {
        onFieldsChanged(moveItem(fields, fromIndex, toIndex));
    }

    function handleDragEnded(event: DragEndEvent) {
        const { active, over } = event;
        if (over === null || active.id === over.id) {
            return;
        }

        moveField(
            fields.findIndex((field) => field.key === active.id),
            fields.findIndex((field) => field.key === over.id),
        );
    }

    function handleAddClicked() {
        if (!canAddField) {
            return;
        }

        onFieldsChanged([
            ...fields,
            {
                // A unique key, so two added fields never clash.
                key: `custom-${crypto.randomUUID()}`,
                label: trimmedNewFieldLabel,
                isCustom: true,
            },
        ]);
        setNewFieldLabel("");
    }

    return (
        <div className="default-fields-editor">
            <h4 className="default-fields-editor__title">{title}</h4>

            {fields.length === 0 && (
                <p className="default-fields-editor__empty">
                    No fields. New characters will start with an empty sheet.
                </p>
            )}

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
                            <div className="default-fields-editor__row">
                                <FieldLabelInput
                                    label={field.label}
                                    otherLabels={fields
                                        .filter(
                                            (other) => other.key !== field.key,
                                        )
                                        .map((other) => other.label)}
                                    onLabelCommitted={(newLabel) =>
                                        renameField(field.key, newLabel)
                                    }
                                />
                                <button
                                    className="button-secondary"
                                    onClick={() => removeField(field.key)}
                                >
                                    Remove
                                </button>
                            </div>
                        </SortableFieldItem>
                    ))}
                </SortableContext>
            </DndContext>

            <div className="default-fields-editor__add">
                <input
                    className="default-fields-editor__add-input"
                    type="text"
                    value={newFieldLabel}
                    placeholder="Add a field, e.g. Fears"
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
                <p className="default-fields-editor__problem">
                    A field with this name already exists.
                </p>
            )}
        </div>
    );
}

export default DefaultFieldsEditor;
