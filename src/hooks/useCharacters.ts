// A "hook" is a function that gives a component some remembered data plus
// the actions that change it. This one owns the whole character list, and
// is the only place that decides when files are saved.

import { useEffect, useRef, useState } from "react";
import { createDuplicateOf, createNewCharacter } from "../data/newCharacter";
import {
  deleteCharacterFolder,
  loadAllCharacters,
  saveCharacter,
} from "../services/characterStorageService";
import type { Character, LoadedCharacter } from "../types/character";
import { createUniqueFolderName } from "../utils/folderName";

// After the last edit, wait this long before writing the file.
// Typing fast then causes one save instead of one save per letter.
const AUTOSAVE_DELAY_MILLISECONDS = 500;

// Pass null while there is no usable characters folder yet.
export function useCharacters(usableFolderPath: string | null) {
  const [characters, setCharacters] = useState<LoadedCharacter[]>([]);
  const [selectedFolderName, setSelectedFolderName] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  // React updates state a little later, not instantly. This "ref" always holds
  // the newest list right now, so two quick edits cannot overwrite each other.
  const latestCharactersRef = useRef<LoadedCharacter[]>([]);

  // One waiting timer per character, keyed by folder name.
  const pendingSaveTimersRef = useRef<Map<string, number>>(new Map());

  // Updates the ref and the state together so they never disagree.
  function replaceCharacters(newCharacters: LoadedCharacter[]) {
    latestCharactersRef.current = newCharacters;
    setCharacters(newCharacters);
  }

  function reportError(whatWasHappening: string, error: unknown) {
    setErrorMessage(`${whatWasHappening}: ${String(error)}`);
  }

  // Load every character whenever the folder changes (including app start).
  useEffect(() => {
    async function loadCharactersFromFolder() {
      setSelectedFolderName(null);

      if (usableFolderPath === null) {
        replaceCharacters([]);
        return;
      }

      try {
        replaceCharacters(await loadAllCharacters(usableFolderPath));
        setErrorMessage(null);
      } catch (error) {
        reportError("Could not load characters", error);
      }
    }

    loadCharactersFromFolder();
  }, [usableFolderPath]);

  function scheduleAutosave(folderName: string, character: Character) {
    if (usableFolderPath === null) {
      return;
    }

    // A newer edit makes the older waiting save pointless, so cancel it.
    const earlierTimer = pendingSaveTimersRef.current.get(folderName);
    if (earlierTimer !== undefined) {
      window.clearTimeout(earlierTimer);
    }

    const newTimer = window.setTimeout(async () => {
      pendingSaveTimersRef.current.delete(folderName);
      try {
        await saveCharacter(usableFolderPath, folderName, character);
      } catch (error) {
        reportError("Could not save", error);
      }
    }, AUTOSAVE_DELAY_MILLISECONDS);

    pendingSaveTimersRef.current.set(folderName, newTimer);
  }

  // Changes some parts of one character, then autosaves it.
  // Example: updateCharacter("aria", { name: "Aria the Bold" })
  function updateCharacter(folderName: string, changes: Partial<Character>) {
    const existingEntry = latestCharactersRef.current.find(
      (entry) => entry.folderName === folderName,
    );
    if (existingEntry === undefined) {
      return;
    }

    const updatedCharacter: Character = {
      ...existingEntry.character,
      ...changes,
      updatedAt: new Date().toISOString(),
    };

    replaceCharacters(
      latestCharactersRef.current.map((entry) =>
        entry.folderName === folderName ? { folderName, character: updatedCharacter } : entry,
      ),
    );

    scheduleAutosave(folderName, updatedCharacter);
  }

  // Saves a brand-new character straight away and puts it at the top of the list.
  async function addCharacter(newCharacter: Character) {
    if (usableFolderPath === null) {
      return;
    }

    const usedFolderNames = latestCharactersRef.current.map((entry) => entry.folderName);
    const folderName = createUniqueFolderName(newCharacter.name, usedFolderNames);

    try {
      await saveCharacter(usableFolderPath, folderName, newCharacter);
      replaceCharacters([
        { folderName, character: newCharacter },
        ...latestCharactersRef.current,
      ]);
      setSelectedFolderName(folderName);
    } catch (error) {
      reportError("Could not create the character", error);
    }
  }

  async function createCharacter() {
    await addCharacter(createNewCharacter("New Character"));
  }

  async function duplicateCharacter(folderName: string) {
    const original = latestCharactersRef.current.find((entry) => entry.folderName === folderName);
    if (original === undefined) {
      return;
    }

    await addCharacter(createDuplicateOf(original.character));
  }

  async function deleteCharacter(folderName: string) {
    if (usableFolderPath === null) {
      return;
    }

    // Do not let a waiting autosave recreate the file we are about to delete.
    const waitingTimer = pendingSaveTimersRef.current.get(folderName);
    if (waitingTimer !== undefined) {
      window.clearTimeout(waitingTimer);
      pendingSaveTimersRef.current.delete(folderName);
    }

    try {
      await deleteCharacterFolder(usableFolderPath, folderName);
      replaceCharacters(
        latestCharactersRef.current.filter((entry) => entry.folderName !== folderName),
      );
      setSelectedFolderName(null);
    } catch (error) {
      reportError("Could not delete the character", error);
    }
  }

  const selectedCharacter =
    characters.find((entry) => entry.folderName === selectedFolderName) ?? null;

  return {
    characters,
    selectedCharacter,
    errorMessage,
    selectCharacter: setSelectedFolderName,
    createCharacter,
    duplicateCharacter,
    deleteCharacter,
    updateCharacter,
  };
}
