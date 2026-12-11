import { useEffect, useRef, useState } from "react";
import "./FieldLabelInput.scss";

interface FieldLabelInputProps {
    // The field's current name, as saved.
    label: string;
    // The names of all the OTHER fields in the same sheet.
    otherLabels: string[];
    // Called with the new name, only when it is valid and different.
    onLabelCommitted: (newLabel: string) => void;
}

// The name of a field, shown like a heading but editable: click it and type.
//
// While typing, the text lives only in this component (the "draft"). The new
// name is handed up when the user finishes (clicks elsewhere or presses Enter),
// and only if it is allowed. Escape cancels. This way a half-typed name such
// as "Fe" can never become a real field name or end up in the saved file.
function FieldLabelInput({
    label,
    otherLabels,
    onLabelCommitted,
}: FieldLabelInputProps) {
    const [draftLabel, setDraftLabel] = useState(label);

    // Pressing Escape has to leave the box WITHOUT saving the draft. But leaving
    // the box triggers the same "finished editing" code as Enter, and that code
    // still sees the old draft. This flag tells it "this is a cancel, skip it".
    // A ref is used (not state) because we need the new value immediately.
    const isCancellingRef = useRef(false);

    // If the saved name changes from the outside, show the new one.
    useEffect(() => {
        setDraftLabel(label);
    }, [label]);

    const trimmedDraft = draftLabel.trim();

    // null means "this name is fine"
    function findProblem(): string | null {
        if (trimmedDraft === "") {
            return "A field needs a name.";
        }

        const isTakenByAnotherField = otherLabels.some(
            (otherLabel) => otherLabel.trim().toLowerCase() === trimmedDraft.toLowerCase(),
        );
        if (isTakenByAnotherField) {
            return "Another field already has this name.";
        }

        return null;
    }

    const problem = findProblem();

    // Called when the user finishes editing
    function commitDraft() {
        if (isCancellingRef.current) {
            isCancellingRef.current = false;
            setDraftLabel(label);
            return;
        }

        if (problem !== null) {
            setDraftLabel(label); // go back to the last good name
            return;
        }

        // Spaces around the name are dropped
        setDraftLabel(trimmedDraft);

        if (trimmedDraft !== label) {
            onLabelCommitted(trimmedDraft);
        }
    }

    return (
        <div className="field-label-input">
            <input
                className={
                    problem === null
                        ? "field-label-input__input"
                        : "field-label-input__input field-label-input__input--invalid"
                }
                type="text"
                value={draftLabel}
                aria-label="Field name"
                aria-invalid={problem !== null}
                title="Click to rename"
                onChange={(event) => setDraftLabel(event.target.value)}
                onBlur={commitDraft}
                onKeyDown={(event) => {
                    if (event.key === "Enter") {
                        event.currentTarget.blur(); // finishing = leaving the box
                    }
                    if (event.key === "Escape") {
                        isCancellingRef.current = true;
                        event.currentTarget.blur();
                    }
                }}
            />

            {problem !== null && (
                <p className="field-label-input__error">{problem}</p>
            )}
        </div>
    )
}

export default FieldLabelInput;