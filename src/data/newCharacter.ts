// Functions that build brand new Character objects
import type { DefaultFieldDefinition } from "../types/appSettings";
import type { Character, CharacterField } from "../types/character";

const CURRENT_SCHEMA_VERSION = 1;

// The fields a new character starts with, as chosen in the settings.
export interface NewCharacterFields {
    personalityFields: DefaultFieldDefinition[];
    contextFields: DefaultFieldDefinition[];
}

// A field of the settings becomes an empty field of the character.
function createEmptyField(definition: DefaultFieldDefinition): CharacterField {
    return { ...definition, value: "" };
}

export function createNewCharacter(
    name: string,
    fields: NewCharacterFields,
): Character {
    const nowAsText = new Date().toISOString();

    return {
        schemaVersion: CURRENT_SCHEMA_VERSION,
        name,
        personalityFields: fields.personalityFields.map(createEmptyField),
        contextFields: fields.contextFields.map(createEmptyField),
        greetings: [],
        tags: [],
        avatarFileName: null,
        avatarCrop: null,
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