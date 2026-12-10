import { useState } from "react";
import type { Character, CharacterField, Greeting } from "../types/character";
import FieldSheetEditor from "./FieldSheetEditor";
import GreetingsEditor from "./GreetingsEditor";
import TagEditor from "./TagEditor";
import "./CharacterEditor.scss";

// A union type: a value of this type can only be one of these exact words.
type SheetTab = "personality" | "context" | "greetings";

interface CharacterEditorProps {
  character: Character;
  onNameChanged: (newName: string) => void;
  // Called when the user leaves the name box (clicks elsewhere or presses Tab).
  onNameEditingFinished: () => void;
  onTagsChanged: (newTags: string[]) => void;
  onPersonalityFieldsChanged: (newFields: CharacterField[]) => void;
  onContextFieldsChanged: (newFields: CharacterField[]) => void;
  onGreetingsChanged: (newGreetings: Greeting[]) => void;
  onDuplicateClicked: () => void;
  onDeleteClicked: () => void;
}

function CharacterEditor({
  character,
  onNameChanged,
  onNameEditingFinished,
  onTagsChanged,
  onPersonalityFieldsChanged,
  onContextFieldsChanged,
  onGreetingsChanged,
  onDuplicateClicked,
  onDeleteClicked,
}: CharacterEditorProps) {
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
        <input
          className="character-editor__name-input"
          type="text"
          value={character.name}
          placeholder="Character name"
          onChange={(event) => onNameChanged(event.target.value)}
          onBlur={onNameEditingFinished}
        />
        <button className="button-secondary" onClick={onDuplicateClicked}>
          Duplicate
        </button>
        <button className="button-danger" onClick={onDeleteClicked}>
          Delete
        </button>
      </header>

      <TagEditor tags={character.tags} onTagsChanged={onTagsChanged} />

      <nav className="character-editor__tabs">
        <button
          className={getTabClassName("personality")}
          onClick={() => setActiveTab("personality")}
        >
          Personality
        </button>
        <button className={getTabClassName("context")} onClick={() => setActiveTab("context")}>
          Context
        </button>
        <button className={getTabClassName("greetings")} onClick={() => setActiveTab("greetings")}>
          First messages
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
        <GreetingsEditor greetings={character.greetings} onGreetingsChanged={onGreetingsChanged} />
      )}
    </div>
  );
}

export default CharacterEditor;
