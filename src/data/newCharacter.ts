// Functions that build brand new Character objects
import type { Character, CharacterField } from "../types/character";

const CURRENT_SCHEMA_VERSION = 1;

function createBuiltInField(key: string, label: string): CharacterField {
    return { key, label, value: "", isCustom: false };
}

export function createNewCharacter(name: string): Character {
    const nowAsText = new Date().toISOString();

    return {
        schemaVersion: CURRENT_SCHEMA_VERSION,
        name,
        personalityFields: [
            createBuiltInField("appearance", "Appearance"),
            createBuiltInField("backstory", "Backstory"),
            createBuiltInField("traits", "Traits"),
            createBuiltInField("speech-style", "Speech style"),
            createBuiltInField("likes-dislikes", "Likes/Dislikes"),
            createBuiltInField("goals", "Goals"),
            createBuiltInField("relationships", "Relationships"),
            createBuiltInField("sexual-preferences", "Sexual preferences"),
        ],
        contextFields: [
            createBuiltInField("context", "Context"),
            createBuiltInField("setting", "Setting"),
            createBuiltInField("engagement", "Engagement"),
            createBuiltInField("system-rules", "System rules"),
        ],
        greetings: [],
        tags: [],
    avatarFileName: null,
        createdAt: nowAsText,
        updatedAt: nowAsText,
    };
}

// Makes an independent copy of a character, with a new name and new dates
export function createDuplicateOf(originalCharacter: Character): Character {
    const nowAsText = new Date().toISOString();

    return {
        // structuredClone copies the whole object including every list inside it,
        // so editing the copy can never change the original by accident.
        ...structuredClone(originalCharacter),
        name: `${originalCharacter.name} (copy)`,
        createdAt: nowAsText,
        updatedAt: nowAsText,
    }
}