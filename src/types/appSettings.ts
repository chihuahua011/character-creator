// What the settings look like. They are saved to settings.json as-is, so what
// you see here is what you see in the file.
import type { ExportFormat } from "../utils/exportFormatters";

// How the list of characters in the sidebar is ordered
export type CharacterSortOrder = "name" | "last-edited";

// One field of a sheet as it is set up in the settings: the same as a
// CharacterField, but without the text (that belongs to each character).
export interface DefaultFieldDefinition {
    key: string;
    label: string;
    // false for the fields the app comes with, true for fields added by the user.
    // A character cannot remove a built-in field, but it can remove a custom one.
    isCustom: boolean;
}

export interface AppSettings {
    // Lets us upgrade old settings files if we ever change this layout.
    schemaVersion: number;
    // true: changes are saved on their own. false: the user presses Save.
    isAutosaveEnabled: boolean;
    // How long to wait after the last edit before an autosave happens.
    // Only these values are allowed: 0.5, 1, 2, 3 ... 10
    autosaveDelaySeconds: number;
    // Ask "are you sure?" before deleting a character, field or first message.
    confirmBeforeDeleting: boolean;
    // The format the Export tab opens with.
    defaultExportFormat: ExportFormat;
    characterSortOrder: CharacterSortOrder;
    // The fields a NEWLY created character starts with. Existing characters
    // keep the fields they already have.
    defaultPersonalityFields: DefaultFieldDefinition[];
    defaultContextFields: DefaultFieldDefinition[];
}

// Everything the settings page can change. Besides the settings themselves,
// that includes the two folders, which are remembered separately because the
// app needs them before it can read settings.json.
export interface SettingsFormValues {
    settings: AppSettings;
    charactersFolderPath: string | null;
    // null means "the settings file lives in the characters folder".
    customSettingsFolderPath: string | null;
}
