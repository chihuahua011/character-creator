// Puts the characters of the sidebar in the order chosen in the settings
import type { CharacterSortOrder } from "../types/appSettings";
import type { LoadedCharacter } from "../types/character";

export function sortCharacters(
    characters: LoadedCharacter[],
    sortOrder: CharacterSortOrder,
): LoadedCharacter[] {
    // `.sort()` changes the list it is called on, so we sort a copy
    const sortedCharacters = [...characters];

    if (sortOrder === "last-edited") {
        // Dates are saved as text like "2026-12-09T14:30:00.000Z", which sorts
        // correctly as plain text. Newest first.
        sortedCharacters.sort((first, second) => 
            second.character.updatedAt.localeCompare(first.character.updatedAt),
        );
    } else {
        sortedCharacters.sort((first, second) => 
            first.character.name.localeCompare(second.character.name),
        )
    }

    return sortedCharacters;
}