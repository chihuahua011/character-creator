import type { ReactNode } from "react";
import { useSortable } from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import "./SortableFieldItem.scss";

interface SortableFieldItemProps {
    // The field's unique key. The drag-and-drop library uses it to tell items apart
    fieldKey: string;
    isFirst: boolean;
    isLast: boolean;
    onMoveUpClicked: () => void;
    onMoveDownClicked: () => void;
    // The field itself (its name row and its text box).
    children: ReactNode;
}

// Wraps one field and adds a small "rail" on its left side with three buttons:
// move up, a handle to drag, and move down. The arrows also work from the
// keyboard, and so does the handle (focus it, press Space, use the arrow keys,
// press Space again)
function SortableFieldItem ({
    fieldKey,
    isFirst,
    isLast,
    onMoveUpClicked,
    onMoveDownClicked,
    children
}: SortableFieldItemProps) {
    // useSortable is the library's hook. It gives us what we need to make this
    // element draggable and to follow it while it moves:
    // - setNodeRef: tells the library which element on the page is this item
    // - attributes and listeners: make the handle react to the mouse and keyboard
    // - transform and transition: where the item is right now while dragging
    const {
        attributes,
        listeners,
        setNodeRef,
        transform,
        transition,
        isDragging,
    } = useSortable({
        id: fieldKey,
    })

    const movementStyle = {
        transform: CSS.Translate.toString(transform),
        transition
    };

    return (
        <section
            ref={setNodeRef}
            style={movementStyle}
            className={
                isDragging
                    ? "sortable-field-item sortable-field-item--dragging"
                    : "sortable-field-item"
            }
        >
            <div className="sortable-field-item__rail">
                <button
                    className="sortable-field-item__button"
                    aria-label="Move field up"
                    title="Move up"
                    disabled={isFirst}
                    onClick={onMoveUpClicked}
                >
                    ▲
                </button>
                <button
                    className="sortable-field-item__button sortable-field-item__handle"
                    aria-label="Drag to reorder this field"
                    title="Drag to reorder"
                    {...attributes}
                    {...listeners}
                >
                    ⋮⋮
                </button>
                <button
                    className="sortable-field-item__button"
                    aria-label="Move field down"
                    title="Move down"
                    disabled={isLast}
                    onClick={onMoveDownClicked}
                >
                    ▼
                </button>
            </div>

            <div className="sortable-field-item__content">{children}</div>
        </section>
    );
}

export default SortableFieldItem;