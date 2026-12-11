// A "hook" is a function that gives a component some remembered data plus
// the actions that change it. This one owns the whole character list, and
// is the only place that decides when files are saved.

import { useEffect, useRef, useState } from "react";
import {
    createDuplicateOf,
    createNewCharacter,
    type NewCharacterFields,
} from "../data/newCharacter";
import {
    askUserToPickImage,
    copyAvatarImage,
    importAvatarImage,
    removeAvatarImage,
} from "../services/avatarService";
import {
    deleteCharacterFolder,
    loadAllCharacters,
    renameCharacterFolder,
    saveCharacter,
} from "../services/characterStorageService";
import type { Character, LoadedCharacter } from "../types/character";
import { createUniqueFolderName } from "../utils/folderName";

// Choices that come from the settings page.
interface CharactersOptions {
    // true: edits are written on their own after a short wait.
    // false: edits stay in memory until the user saves them.
    isAutosaveEnabled: boolean;
    // After the last edit, wait this long before writing the file.
    // Typing fast then causes one save instead of one save per letter.
    autosaveDelayMilliseconds: number;
    // The fields a newly created character starts with.
    newCharacterFields: NewCharacterFields;
}

// Pass null while there is no usable characters folder yet.
export function useCharacters(
    usableFolderPath: string | null,
    {
        isAutosaveEnabled,
        autosaveDelayMilliseconds,
        newCharacterFields,
    }: CharactersOptions,
) {
    const [characters, setCharacters] = useState<LoadedCharacter[]>([]);
    const [selectedFolderName, setSelectedFolderName] = useState<string | null>(
        null,
    );
    const [errorMessage, setErrorMessage] = useState<string | null>(null);

    // Folder names of characters with edits that are not written to disk yet.
    // This only fills up while autosave is off.
    const [unsavedFolderNames, setUnsavedFolderNames] = useState<string[]>([]);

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
            setUnsavedFolderNames([]);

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

    // Stops a waiting autosave of one character, if there is one.
    function cancelWaitingAutosave(folderName: string) {
        const waitingTimer = pendingSaveTimersRef.current.get(folderName);
        if (waitingTimer !== undefined) {
            window.clearTimeout(waitingTimer);
            pendingSaveTimersRef.current.delete(folderName);
        }
    }

    function markAsUnsaved(folderName: string) {
        setUnsavedFolderNames((currentNames) =>
            currentNames.includes(folderName)
                ? currentNames
                : [...currentNames, folderName],
        );
    }

    function scheduleAutosave(folderName: string, character: Character) {
        if (usableFolderPath === null) {
            return;
        }

        // A newer edit makes the older waiting save pointless, so cancel it.
        cancelWaitingAutosave(folderName);

        const newTimer = window.setTimeout(async () => {
            pendingSaveTimersRef.current.delete(folderName);
            try {
                await saveCharacter(usableFolderPath, folderName, character);
            } catch (error) {
                reportError("Could not save", error);
            }
        }, autosaveDelayMilliseconds);

        pendingSaveTimersRef.current.set(folderName, newTimer);
    }

    // Changes some parts of one character, then autosaves it
    // (or, with autosave off, marks it as having unsaved changes).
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
                entry.folderName === folderName
                    ? { folderName, character: updatedCharacter }
                    : entry,
            ),
        );

        if (isAutosaveEnabled) {
            scheduleAutosave(folderName, updatedCharacter);
        } else {
            markAsUnsaved(folderName);
        }
    }

    // Saves a brand-new character straight away and puts it at the top of the list.
    // When duplicating, `avatarToCopy` says which avatar file to copy over.
    async function addCharacter(
        newCharacter: Character,
        avatarToCopy?: { sourceFolderName: string; avatarFileName: string },
    ) {
        if (usableFolderPath === null) {
            return;
        }

        const usedFolderNames = latestCharactersRef.current.map(
            (entry) => entry.folderName,
        );
        const folderName = createUniqueFolderName(
            newCharacter.name,
            usedFolderNames,
        );

        try {
            await saveCharacter(usableFolderPath, folderName, newCharacter);

            // The copy happens BEFORE the character appears on screen, so its
            // picture is already there the first time the screen asks for it.
            if (avatarToCopy !== undefined) {
                try {
                    await copyAvatarImage(
                        usableFolderPath,
                        avatarToCopy.sourceFolderName,
                        folderName,
                        avatarToCopy.avatarFileName,
                    );
                } catch (error) {
                    // A missing avatar should not stop the duplicate from being created.
                    reportError(
                        "The character was duplicated, but its avatar could not be copied",
                        error,
                    );
                }
            }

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
        await addCharacter(
            createNewCharacter("New Character", newCharacterFields),
        );
    }

    async function duplicateCharacter(folderName: string) {
        const original = latestCharactersRef.current.find(
            (entry) => entry.folderName === folderName,
        );
        if (original === undefined) {
            return;
        }

        const originalAvatarFileName = original.character.avatarFileName;

        await addCharacter(
            createDuplicateOf(original.character),
            originalAvatarFileName === null
                ? undefined
                : {
                      sourceFolderName: folderName,
                      avatarFileName: originalAvatarFileName,
                  },
        );
    }

    async function deleteCharacter(folderName: string) {
        if (usableFolderPath === null) {
            return;
        }

        // Do not let a waiting autosave recreate the file we are about to delete.
        cancelWaitingAutosave(folderName);

        try {
            await deleteCharacterFolder(usableFolderPath, folderName);
            replaceCharacters(
                latestCharactersRef.current.filter(
                    (entry) => entry.folderName !== folderName,
                ),
            );
            setSelectedFolderName(null);
            setUnsavedFolderNames((currentNames) =>
                currentNames.filter((name) => name !== folderName),
            );
        } catch (error) {
            reportError("Could not delete the character", error);
        }
    }

    // A picture file is written to disk the moment it is chosen or removed, so
    // the character file must match it straight away. With autosave off nothing
    // else would write it.
    async function saveNowIfAutosaveIsOff(folderName: string) {
        if (!isAutosaveEnabled) {
            await saveCharacterNow(folderName);
        }
    }

    // Lets the user pick a picture, stores it, and remembers its file name.
    async function chooseAvatarImage(folderName: string) {
        if (usableFolderPath === null) {
            return;
        }

        try {
            const sourceImagePath = await askUserToPickImage();
            if (sourceImagePath === null) {
                return; // the user cancelled
            }

            const avatarFileName = await importAvatarImage(
                usableFolderPath,
                folderName,
                sourceImagePath,
            );
            updateCharacter(folderName, { avatarFileName });
            await saveNowIfAutosaveIsOff(folderName);
        } catch (error) {
            reportError("Could not use that image", error);
        }
    }

    async function removeAvatar(folderName: string) {
        const entry = latestCharactersRef.current.find(
            (item) => item.folderName === folderName,
        );
        if (
            usableFolderPath === null ||
            entry === undefined ||
            entry.character.avatarFileName === null
        ) {
            return;
        }

        try {
            await removeAvatarImage(
                usableFolderPath,
                folderName,
                entry.character.avatarFileName,
            );
            updateCharacter(folderName, { avatarFileName: null });
            await saveNowIfAutosaveIsOff(folderName);
        } catch (error) {
            reportError("Could not remove the avatar", error);
        }
    }

    // Moves a character's folder so its name matches the character's current
    // name. Returns the folder name afterwards (the same one if nothing moved).
    async function matchFolderNameToCharacterName(
        folderName: string,
    ): Promise<string> {
        if (usableFolderPath === null) {
            return folderName;
        }

        const entry = latestCharactersRef.current.find(
            (item) => item.folderName === folderName,
        );
        if (entry === undefined) {
            return folderName;
        }

        // The new name must not clash with any OTHER character's folder.
        const otherFolderNames = latestCharactersRef.current
            .filter((item) => item.folderName !== folderName)
            .map((item) => item.folderName);
        const wantedFolderName = createUniqueFolderName(
            entry.character.name,
            otherFolderNames,
        );

        if (wantedFolderName === folderName) {
            return folderName; // already named correctly, nothing to do
        }

        try {
            await renameCharacterFolder(
                usableFolderPath,
                folderName,
                wantedFolderName,
            );

            replaceCharacters(
                latestCharactersRef.current.map((item) =>
                    item.folderName === folderName
                        ? { ...item, folderName: wantedFolderName }
                        : item,
                ),
            );

            // Keep the same character selected under its new folder name,
            // and keep it marked as unsaved if it was.
            setSelectedFolderName((currentlySelected) =>
                currentlySelected === folderName
                    ? wantedFolderName
                    : currentlySelected,
            );
            setUnsavedFolderNames((currentNames) =>
                currentNames.map((name) =>
                    name === folderName ? wantedFolderName : name,
                ),
            );

            return wantedFolderName;
        } catch (error) {
            reportError("Could not rename the character folder", error);
            return folderName;
        }
    }

    // We call this when the user finishes editing the name, not on every letter,
    // so the folder is not renamed again and again while typing.
    async function renameFolderToMatchName(folderName: string) {
        // With autosave off, nothing on disk changes until the user saves.
        // Saving renames the folder too (see saveCharacterNow).
        if (usableFolderPath === null || !isAutosaveEnabled) {
            return;
        }

        const entry = latestCharactersRef.current.find(
            (item) => item.folderName === folderName,
        );
        if (entry === undefined) {
            return;
        }

        try {
            // If an autosave is still waiting, do it now. Otherwise it would run
            // later and write into the old folder name, which no longer exists.
            if (pendingSaveTimersRef.current.has(folderName)) {
                cancelWaitingAutosave(folderName);
                await saveCharacter(
                    usableFolderPath,
                    folderName,
                    entry.character,
                );
            }
        } catch (error) {
            reportError("Could not save", error);
            return;
        }

        await matchFolderNameToCharacterName(folderName);
    }

    // Writes one character to disk right now: the Save button (autosave off).
    async function saveCharacterNow(folderName: string) {
        if (usableFolderPath === null) {
            return;
        }

        // A waiting autosave is pointless, we are saving right now.
        cancelWaitingAutosave(folderName);

        const finalFolderName =
            await matchFolderNameToCharacterName(folderName);

        const characterToSave = latestCharactersRef.current.find(
            (entry) => entry.folderName === finalFolderName,
        )?.character;
        if (characterToSave === undefined) {
            return;
        }

        try {
            await saveCharacter(
                usableFolderPath,
                finalFolderName,
                characterToSave,
            );

            // If the user kept typing while the file was being written, there
            // is a newer version and the character is still unsaved.
            const newestCharacter = latestCharactersRef.current.find(
                (entry) => entry.folderName === finalFolderName,
            )?.character;
            if (newestCharacter === characterToSave) {
                setUnsavedFolderNames((currentNames) =>
                    currentNames.filter((name) => name !== finalFolderName),
                );
            }
        } catch (error) {
            reportError("Could not save", error);
        }
    }

    async function saveAllUnsavedCharacters() {
        // `unsavedFolderNames` is a snapshot, so renames done while saving
        // one character cannot confuse the loop.
        for (const folderName of unsavedFolderNames) {
            await saveCharacterNow(folderName);
        }
    }

    // When autosave is switched on, anything that was waiting for a manual save
    // is written right away.
    useEffect(() => {
        if (isAutosaveEnabled && unsavedFolderNames.length > 0) {
            saveAllUnsavedCharacters();
        }
    }, [isAutosaveEnabled]);

    const selectedCharacter =
        characters.find((entry) => entry.folderName === selectedFolderName) ??
        null;

    return {
        characters,
        selectedCharacter,
        errorMessage,
        selectCharacter: setSelectedFolderName,
        createCharacter,
        duplicateCharacter,
        deleteCharacter,
        updateCharacter,
        renameFolderToMatchName,
        chooseAvatarImage,
        removeAvatar,
        unsavedFolderNames,
        saveCharacterNow,
        saveAllUnsavedCharacters,
    };
}
