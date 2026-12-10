// Pure helper functions for searching and filtering the character list.
// "Pure" means: they only look at what they are given and change nothing,
// which makes them easy to understand and to test.
import type { Character, LoadedCharacter } from "../types/character";

// Every tag used by at least one character, each one, in alphabetical order
export function collectAllTags(characters: LoadedCharacter[]): string[] {
    // A set is a list that silently ignored duplicates
    const uniqueTags = new Set<string>();

    for (const loadedCharacter of characters) {
        for (const tag of loadedCharacter.character.tags) {
            uniqueTags.add(tag);
        }
    }

    return [...uniqueTags].sort((first, second) => first.localeCompare(second));
}

// Joins everything searchable about a character into one lowercase text
function buildSearchableText(character: Character): string {
    const textParts: string[] = [character.name, ...character.tags];

    for (const field of [...character.personalityFields, ...character.contextFields]) {
        textParts.push(field.label, field.value);
    }

    for (const greeting of character.greetings) {
        textParts.push(greeting.title, greeting.text);
    }

    return textParts.join("\n").toLowerCase();
}

// A character is shown when it contains the search text (if any) AND carries
// every selected tag
export function characterMatchesFilters(
    character: Character,
    searchText: string,
    activeTags: string[],
): boolean {
    const hasAllActiveTags = activeTags.every((activeTag) => character.tags.includes(activeTag));
    if (!hasAllActiveTags) {
        return false;
    }

    const trimmedSearchText = searchText.trim().toLowerCase();
    if (trimmedSearchText === "") {
        return true;
    }

    return buildSearchableText(character).includes(trimmedSearchText);
}