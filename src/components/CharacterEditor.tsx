import { useState } from "react";
import { useSettings } from "../contexts/SettingsContext";
import type { Character, CharacterField, Greeting } from "../types/character";
import AvatarImage from "./AvatarImage";
import ExportPanel from "./ExportPanel";
import FieldSheetEditor from "./FieldSheetEditor";
import GreetingsEditor from "./GreetingsEditor";
import TagEditor from "./TagEditor";
import "./CharacterEditor.scss";

// A union type: a value of this type can only be one of these exact words.
type SheetTab = "personality" | "context" | "greetings" | "export";

interface CharacterEditorProps {
    charactersFolderPath: string;
    folderName: string;
    character: Character;
    onNameChanged: (newName: string) => void;
    // Called when the user leaves the name box (clicks elsewhere or presses Tab).
    onNameEditingFinished: () => void;
    onTagsChanged: (newTags: string[]) => void;
    onChooseAvatarClicked: () => void;
    onCropAvatarClicked: () => void;
    onRemoveAvatarClicked: () => void;
    onPersonalityFieldsChanged: (newFields: CharacterField[]) => void;
    onContextFieldsChanged: (newFields: CharacterField[]) => void;
    onGreetingsChanged: (newGreetings: Greeting[]) => void;
    // Only used while autosave is off: whether this character has edits that
    // are not on disk yet, and what the Save button does.
    hasUnsavedChanges: boolean;
    onSaveClicked: () => void;
    onDuplicateClicked: () => void;
    onDeleteClicked: () => void;
}

function CharacterEditor({
    charactersFolderPath,
    folderName,
    character,
    onNameChanged,
    onNameEditingFinished,
    onTagsChanged,
    onChooseAvatarClicked,
    onCropAvatarClicked,
    onRemoveAvatarClicked,
    onPersonalityFieldsChanged,
    onContextFieldsChanged,
    onGreetingsChanged,
    hasUnsavedChanges,
    onSaveClicked,
    onDuplicateClicked,
    onDeleteClicked,
}: CharacterEditorProps) {
    const { isAutosaveEnabled } = useSettings();
    const [activeTab, setActiveTab] = useState<SheetTab>("personality");

    // Gives a tab button its look, depending on whether it is the open tab.
    function getTabClassName(tab: SheetTab): string {
        return tab === activeTab
            ? "character-editor__tab character-editor__tab--active"
            : "character-editor__tab";
    }

    return (
        <div className="character-editor">
            <header className="character-editor__header">
                <div className="character-editor__avatar">
                    <AvatarImage
                        charactersFolderPath={charactersFolderPath}
                        folderName={folderName}
                        avatarFileName={character.avatarFileName}
                        avatarCrop={character.avatarCrop}
                        characterName={character.name}
                        sizeInPixels={96}
                    />
                    <div className="character-editor__avatar-buttons">
                        <button
                            className="button-secondary character-editor__small-button"
                            onClick={onChooseAvatarClicked}
                        >
                            {character.avatarFileName === null
                                ? "Add image"
                                : "Change"}
                        </button>
                        {character.avatarFileName !== null && (
                            <>
                                <button
                                    className="button-secondary character-editor__small-button"
                                    onClick={onCropAvatarClicked}
                                >
                                    Crop
                                </button>
                                <button
                                    className="button-secondary character-editor__small-button"
                                    onClick={onRemoveAvatarClicked}
                                >
                                    Remove
                                </button>
                            </>
                        )}
                    </div>
                </div>

                <div className="character-editor__identity">
                    <div className="character-editor__name-row">
                        <input
                            className="character-editor__name-input"
                            type="text"
                            value={character.name}
                            placeholder="Character name"
                            onChange={(event) =>
                                onNameChanged(event.target.value)
                            }
                            onBlur={onNameEditingFinished}
                        />
                        {!isAutosaveEnabled && (
                            <>
                                <span
                                    className={
                                        hasUnsavedChanges
                                            ? "character-editor__save-status character-editor__save-status--unsaved"
                                            : "character-editor__save-status"
                                    }
                                >
                                    {hasUnsavedChanges
                                        ? "Unsaved changes"
                                        : "All changes saved"}
                                </span>
                                <button
                                    disabled={!hasUnsavedChanges}
                                    onClick={onSaveClicked}
                                >
                                    Save
                                </button>
                            </>
                        )}
                        <button
                            className="button-secondary"
                            onClick={onDuplicateClicked}
                        >
                            Duplicate
                        </button>
                        <button
                            className="button-danger"
                            onClick={onDeleteClicked}
                        >
                            Delete
                        </button>
                    </div>

                    <TagEditor
                        tags={character.tags}
                        onTagsChanged={onTagsChanged}
                    />
                </div>
            </header>

            <nav className="character-editor__tabs">
                <button
                    className={getTabClassName("personality")}
                    onClick={() => setActiveTab("personality")}
                >
                    Personality
                </button>
                <button
                    className={getTabClassName("context")}
                    onClick={() => setActiveTab("context")}
                >
                    Context
                </button>
                <button
                    className={getTabClassName("greetings")}
                    onClick={() => setActiveTab("greetings")}
                >
                    First messages
                </button>
                <button
                    className={getTabClassName("export")}
                    onClick={() => setActiveTab("export")}
                >
                    Export
                </button>
            </nav>

            {activeTab === "personality" && (
                <FieldSheetEditor
                    fields={character.personalityFields}
                    onFieldsChanged={onPersonalityFieldsChanged}
                />
            )}

            {activeTab === "context" && (
                <FieldSheetEditor
                    fields={character.contextFields}
                    onFieldsChanged={onContextFieldsChanged}
                />
            )}

            {activeTab === "greetings" && (
                <GreetingsEditor
                    greetings={character.greetings}
                    onGreetingsChanged={onGreetingsChanged}
                />
            )}

            {activeTab === "export" && <ExportPanel character={character} />}
        </div>
    );
}

export default CharacterEditor;
