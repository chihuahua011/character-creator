import { getVersion } from "@tauri-apps/api/app";
import { useEffect, useState } from "react";
import CharacterEditor from "./components/CharacterEditor";
import CharacterList from "./components/CharacterList";
import FolderSetupPanel from "./components/FolderSetupPanel";
import { useCharacters } from "./hooks/useCharacters";
import { characterMatchesFilters, collectAllTags } from "./utils/characterFilter";
import {
  askUserToPickFolder,
  checkFolder,
  loadSavedFolderPath,
  saveFolderPath,
} from "./services/charactersFolderService";
import { askUserToConfirm } from "./services/dialogService";
import type { FolderCheckResult } from "./types/folderCheckResult";
import "./App.scss";

function App() {
  const [charactersFolderPath, setCharactersFolderPath] = useState<string | null>(null);
  const [folderCheckResult, setFolderCheckResult] = useState<FolderCheckResult | null>(null);
  const [isFolderSettingsOpen, setIsFolderSettingsOpen] = useState(false);
  const [appVersion, setAppVersion] = useState<string | null>(null);
  const [searchText, setSearchText] = useState("");
  const [selectedFilterTags, setSelectedFilterTags] = useState<string[]>([]);

  // Only a folder that passed the check counts as usable.
  const usableFolderPath = folderCheckResult?.isUsable ? charactersFolderPath : null;

  const {
    characters,
    selectedCharacter,
    errorMessage,
    selectCharacter,
    createCharacter,
    duplicateCharacter,
    deleteCharacter,
    updateCharacter,
    renameFolderToMatchName,
    chooseAvatarImage,
    removeAvatar,
  } = useCharacters(usableFolderPath);

  // Everything below is worked out from the data on every render, so it can
  // never get out of date: nothing needs to be "kept in sync".
  const availableTags = collectAllTags(characters);

  // A tag filter only counts while some character still uses that tag.
  const activeFilterTags = selectedFilterTags.filter((tag) => availableTags.includes(tag));

  const visibleCharacters = characters.filter((loadedCharacter) =>
    characterMatchesFilters(loadedCharacter.character, searchText, activeFilterTags),
  );

  function handleTagToggled(tag: string) {
    setSelectedFilterTags(
      activeFilterTags.includes(tag)
        ? activeFilterTags.filter((activeTag) => activeTag !== tag)
        : [...activeFilterTags, tag],
    );
  }

  function handleClearFiltersClicked() {
    setSearchText("");
    setSelectedFilterTags([]);
  }

  // Ask Tauri which version this app is. It reads the number from tauri.conf.json.
  useEffect(() => {
    getVersion().then(setAppVersion);
  }, []);

  // Runs once when the app starts: reload the folder chosen last time.
  useEffect(() => {
    async function restoreSavedFolder() {
      const savedFolderPath = loadSavedFolderPath();
      if (savedFolderPath === null) {
        return;
      }

      setCharactersFolderPath(savedFolderPath);
      setFolderCheckResult(await checkFolder(savedFolderPath));
    }

    restoreSavedFolder();
  }, []);

  async function handleChooseFolderClicked() {
    const chosenFolderPath = await askUserToPickFolder();
    if (chosenFolderPath === null) {
      return;
    }

    const checkResult = await checkFolder(chosenFolderPath);
    setFolderCheckResult(checkResult);

    if (checkResult.isUsable) {
      setCharactersFolderPath(chosenFolderPath);
      saveFolderPath(chosenFolderPath);
      setIsFolderSettingsOpen(false);
    }
  }

  async function handleDeleteClicked(folderName: string, characterName: string) {
    const userConfirmed = await askUserToConfirm(
      `Delete "${characterName}" and all of its files? This cannot be undone.`,
    );

    if (userConfirmed) {
      await deleteCharacter(folderName);
    }
  }

  // The main area shows one of three things.
  function renderMainArea() {
    if (usableFolderPath === null || isFolderSettingsOpen) {
      return (
        <FolderSetupPanel
          charactersFolderPath={charactersFolderPath}
          folderCheckResult={folderCheckResult}
          onChooseFolderClicked={handleChooseFolderClicked}
        />
      );
    }

    if (selectedCharacter === null) {
      return <p className="app-layout__hint">Select a character, or create a new one.</p>;
    }

    const { folderName, character } = selectedCharacter;

    return (
      <CharacterEditor
        charactersFolderPath={usableFolderPath}
        folderName={folderName}
        // The key must stay the same when the folder is renamed, otherwise React
        // would treat it as a new editor and reset the open tab. createdAt never changes.
        key={character.createdAt}
        character={character}
        onNameChanged={(newName) => updateCharacter(folderName, { name: newName })}
        onNameEditingFinished={() => renameFolderToMatchName(folderName)}
        onTagsChanged={(newTags) => updateCharacter(folderName, { tags: newTags })}
        onChooseAvatarClicked={() => chooseAvatarImage(folderName)}
        onRemoveAvatarClicked={() => removeAvatar(folderName)}
        onPersonalityFieldsChanged={(newFields) =>
          updateCharacter(folderName, { personalityFields: newFields })
        }
        onContextFieldsChanged={(newFields) =>
          updateCharacter(folderName, { contextFields: newFields })
        }
        onGreetingsChanged={(newGreetings) =>
          updateCharacter(folderName, { greetings: newGreetings })
        }
        onDuplicateClicked={() => duplicateCharacter(folderName)}
        onDeleteClicked={() => handleDeleteClicked(folderName, character.name)}
      />
    );
  }

  return (
    <div className="app-layout">
      <aside className="app-layout__sidebar">
        <h1 className="app-layout__title">Character Creator</h1>

        {usableFolderPath !== null && (
          <CharacterList
            charactersFolderPath={usableFolderPath}
            characters={visibleCharacters}
            selectedFolderName={selectedCharacter?.folderName ?? null}
            onCharacterSelected={selectCharacter}
            onNewCharacterClicked={createCharacter}
            searchText={searchText}
            onSearchTextChanged={setSearchText}
            availableTags={availableTags}
            activeTags={activeFilterTags}
            onTagToggled={handleTagToggled}
            onClearFiltersClicked={handleClearFiltersClicked}
          />
        )}

        <button
          className="button-secondary app-layout__folder-button"
          onClick={() => setIsFolderSettingsOpen(!isFolderSettingsOpen)}
        >
          Characters folder
        </button>

        {appVersion !== null && <p className="app-layout__version">Version {appVersion}</p>}
      </aside>

      <main className="app-layout__content">
        {errorMessage !== null && <p className="app-layout__error">{errorMessage}</p>}
        {renderMainArea()}
      </main>
    </div>
  );
}

export default App;
