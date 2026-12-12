import type { LoadedCharacter } from "../types/character";
import AvatarImage from "./AvatarImage";
import "./CharacterList.scss";

interface CharacterListProps {
    charactersFolderPath: string;
    // Only the characters that pass the current search and tag filters.
    characters: LoadedCharacter[];
    selectedFolderName: string | null;
    onCharacterSelected: (folderName: string) => void;
    onNewCharacterClicked: () => void;

    searchText: string;
    onSearchTextChanged: (newSearchText: string) => void;
    // Every tag in use, and the ones currently used as filters.
    availableTags: string[];
    activeTags: string[];
    onTagToggled: (tag: string) => void;
    onClearFiltersClicked: () => void;

    // Only filled while autosave is off: characters with edits not saved yet.
    unsavedFolderNames: string[];
    onSaveAllClicked: () => void;
}

function CharacterList({
    charactersFolderPath,
    characters,
    selectedFolderName,
    onCharacterSelected,
    onNewCharacterClicked,
    searchText,
    onSearchTextChanged,
    availableTags,
    activeTags,
    onTagToggled,
    onClearFiltersClicked,
    unsavedFolderNames,
    onSaveAllClicked,
}: CharacterListProps) {
    const isFilterActive = searchText.trim() !== "" || activeTags.length > 0;

    return (
        <div className="character-list">
            <button onClick={onNewCharacterClicked}>+ New character</button>

            <input
                className="character-list__search"
                type="search"
                value={searchText}
                placeholder="Search characters..."
                onChange={(event) => onSearchTextChanged(event.target.value)}
            />

            {availableTags.length > 0 && (
                <div className="character-list__tags">
                    {availableTags.map((tag) => (
                        <button
                            key={tag}
                            className={
                                activeTags.includes(tag)
                                    ? "character-list__tag character-list__tag--active"
                                    : "character-list__tag"
                            }
                            onClick={() => onTagToggled(tag)}
                        >
                            {tag}
                        </button>
                    ))}
                </div>
            )}

            {isFilterActive && (
                <button
                    className="button-secondary"
                    onClick={onClearFiltersClicked}
                >
                    Clear search and filters
                </button>
            )}

            {unsavedFolderNames.length > 0 && (
                <button onClick={onSaveAllClicked}>
                    Save all ({unsavedFolderNames.length})
                </button>
            )}

            {characters.length === 0 && (
                <p className="character-list__empty">
                    {isFilterActive
                        ? "No characters match."
                        : "No characters yet."}
                </p>
            )}

            <ul className="character-list__items">
                {characters.map((loadedCharacter) => {
                    const isSelected =
                        loadedCharacter.folderName === selectedFolderName;

                    return (
                        <li key={loadedCharacter.folderName}>
                            <button
                                className={
                                    isSelected
                                        ? "character-list__item character-list__item--selected"
                                        : "character-list__item"
                                }
                                onClick={() =>
                                    onCharacterSelected(
                                        loadedCharacter.folderName,
                                    )
                                }
                            >
                                <AvatarImage
                                    charactersFolderPath={charactersFolderPath}
                                    folderName={loadedCharacter.folderName}
                                    avatarFileName={
                                        loadedCharacter.character.avatarFileName
                                    }
                                    avatarCrop={
                                        loadedCharacter.character.avatarCrop
                                    }
                                    characterName={
                                        loadedCharacter.character.name
                                    }
                                    sizeInPixels={28}
                                />
                                <span className="character-list__item-name">
                                    {loadedCharacter.character.name ||
                                        "(unnamed)"}
                                </span>
                                {unsavedFolderNames.includes(
                                    loadedCharacter.folderName,
                                ) && (
                                    <span
                                        className="character-list__unsaved-dot"
                                        title="Unsaved changes"
                                        aria-label="Unsaved changes"
                                    >
                                        ●
                                    </span>
                                )}
                            </button>
                        </li>
                    );
                })}
            </ul>
        </div>
    );
}

export default CharacterList;
