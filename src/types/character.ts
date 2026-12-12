// These types describe what a character looks like. They are saved to
// character.json as-is, so what you see here is what you see in the file.

// One labelled text box on a sheet, for example "Appearance" or "Backstory".
// Because the sheets are just lists of these, adding a custom field later
// means adding one more item to the list. Nothing else has to change.
export interface CharacterField {
    // Short stable identifier, e.g. "speech-style". Never shown to the user.
    key: string;
    // The name the user sees, and the [Header] used in the text export.
    label: string;
    // What user typed
    value: string;
    // false for the built-in fields, true for fields the user added.
    isCustom: boolean;
}

// One possible first message.
export interface Greeting {
    id: string;
    title: string;
    text: string;
    isDefault: boolean;
}

// Which part of the avatar picture is shown inside the round avatar.
// The picture itself is never cut: only these three numbers are saved, so the
// crop can be changed again at any time. See utils/avatarCrop.ts for what they mean.
export interface AvatarCrop {
    zoom: number;
    focusX: number;
    focusY: number;
}

export interface Character {
    // Lets us upgrade old files if we ever change this layout.
    schemaVersion: number;
    name: string;
    personalityFields: CharacterField[];
    contextFields: CharacterField[];
    greetings: Greeting[];
    tags: string[];
    // Name of the picture file inside the character's folder, or null if there is none.
    avatarFileName: string | null;
    // null means "no crop chosen": the middle of the picture is shown.
    avatarCrop: AvatarCrop | null;
    // Dates are stored as text such as "2026-12-09T14:30:00.000Z"
    createdAt: string;
    updatedAt: string;
}

// A character together with the name of the folder it is saved in.
// The folder name never changes, even when the character is renamed.
export interface LoadedCharacter {
    folderName: string;
    character: Character;
}