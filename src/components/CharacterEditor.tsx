import type { Character } from "../types/character";
import "./CharacterEditor.scss";

interface CharacterEditorProps {
    character: Character;
    onNameChanged: (newName: string) => void;
    onDuplicateClicked: () => void;
    onDeleteClicked: () => void;
}

function CharacterEditor( {
    character,
    onNameChanged,
    onDuplicateClicked,
    onDeleteClicked,
}: CharacterEditorProps) {
    return (
        <div className="character-editor">
            <header className="character-editor__header">
                <input 
                    className="character-editor__name-input" 
                    type="text"
                    value={character.name}
                    placeholder="Character name"
                    onChange={(event) => onNameChanged(event.target.value)}
                />
                <button className="button-secondary" onClick={onDuplicateClicked}>Duplicate</button>
                <button className="button-danger" onClick={onDeleteClicked}>Delete</button>
            </header>

            <p className="character-editor__placeholder">
                The Personality and Context sheets will appear here in the next step.
            </p>
        </div>
    )
}

export default CharacterEditor;