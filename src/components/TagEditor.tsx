import { useState } from "react";
import "./TagEditor.scss";

interface TagEditorProps {
    tags: string[];
    onTagsChanged: (newTags: string[]) => void;
}

// Tags are stored in lowercase with single spaces, so "Fantasy" and "fantasy" count as the same tag.
function normalizeTag(rawTag: string): string {
    return rawTag.trim().toLowerCase().replace(/\s+/g, " ");
}

function TagEditor({ tags, onTagsChanged }: TagEditorProps) {
    const [newTagText, setNewTagText] = useState("");

    // Turn the typed text into tags. A comma separates several tags,
    // so pasting "fantasy, bard, elf" adds three of them.
    function addTagsFromText() {
        const tagsBeingAdded: string[] = [];

        for (const rawTag of newTagText.split(",")) {
            const tag = normalizeTag(rawTag);
            const isNew = !tags.includes(tag) && !tagsBeingAdded.includes(tag);

            if (tag !== "" && isNew) {
                tagsBeingAdded.push(tag);
            }
        }

        if (tagsBeingAdded.length > 0) {
            onTagsChanged([...tags, ...tagsBeingAdded]);
        }

        setNewTagText("");
    }

    function removeTag(tagToRemove: string) {
        onTagsChanged(tags.filter((tag) => tag !== tagToRemove));
    }

    return (
        <div className="tag-editor">
            {tags.map((tag) => (
                <span className="tag-editor__tag" key={tag}>
                    {tag}
                    <button
                        className="tag-editor__remove-button"
                        aria-label={`Remove tag ${tag}`}
                        onClick={() => removeTag(tag)}
                    >
                        ×
                    </button>
                </span>
            ))}

            <input
                className="tag-editor__input"
                type="text"
                value={newTagText}
                placeholder="Add a tag..."
                onChange={(event) => setNewTagText(event.target.value)}
                onKeyDown={(event) => {
                    if (event.key === "Enter" || event.key === ",") {
                        event.preventDefault(); // keep the comma out of the text box
                        addTagsFromText();
                    }
                }}
                onBlur={addTagsFromText}
            />
        </div>
    );
}

export default TagEditor;