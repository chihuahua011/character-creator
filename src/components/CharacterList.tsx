import type { LoadedCharacter } from "../types/character";
import "./CharacterList.scss";

interface CharacterListProps {
  characters: LoadedCharacter[];
  selectedFolderName: string | null;
  onCharacterSelected: (folderName: string) => void;
  onNewCharacterClicked: () => void;
}

function CharacterList({
  characters,
  selectedFolderName,
  onCharacterSelected,
  onNewCharacterClicked,
}: CharacterListProps) {
  return (
    <div className="character-list">
      <button onClick={onNewCharacterClicked}>+ New character</button>

      {characters.length === 0 && (
        <p className="character-list__empty">No characters yet.</p>
      )}

      <ul className="character-list__items">
        {characters.map((loadedCharacter) => {
          const isSelected = loadedCharacter.folderName === selectedFolderName;

          return (
            <li key={loadedCharacter.folderName}>
              <button
                className={
                  isSelected
                    ? "character-list__item character-list__item--selected"
                    : "character-list__item"
                }
                onClick={() => onCharacterSelected(loadedCharacter.folderName)}
              >
                {loadedCharacter.character.name || "(unnamed)"}
              </button>
            </li>
          );
        })}
      </ul>
    </div>
  );
}

export default CharacterList;
