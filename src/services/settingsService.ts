// Reads and writes the settings. Two different things are remembered:
//
// 1. WHERE the settings file is. The app must know this before it can read
//    the file, so it cannot be stored inside the file. It is remembered the
//    same way as the characters folder (see charactersFolderService.ts).
// 2. The settings themselves, in a file called settings.json.
import { invoke } from "@tauri-apps/api/core";
import { CURRENT_SETTINGS_SCHEMA_VERSION, DEFAULT_SETTINGS } from "../data/defaultSettings";
import type { AppSettings, DefaultFieldDefinition } from "../types/appSettings";
import { snapToAllowedDelay } from "../utils/autosaveDelay";

// The name under which we remember a folder chosen just for the settings file.
// When nothing is remembered, the settings file lives in the characters folder.
const SETTINGS_FOLDER_STORAGE_KEY = "settingsFolderPath";

export function loadCustomSettingsFolderPath(): string | null {
    return localStorage.getItem(SETTINGS_FOLDER_STORAGE_KEY);
}

// Passing null means "no special folder: use the characters folder".
export function saveCustomSettingsFolderPath(folderPath: string | null): void {
    if (folderPath === null) {
        localStorage.removeItem(SETTINGS_FOLDER_STORAGE_KEY);
    } else {
        localStorage.setItem(SETTINGS_FOLDER_STORAGE_KEY, folderPath);
    }
}

// Reads settings.json from a folder. Resolves to null when the file does not exist
export async function readSettingsFileText(
    settingsFolderPath: string,
): Promise<string | null> {
    return await invoke<string | null>("read_settings_file", {
        settingsFolder: settingsFolderPath,
    });
}

// Checks a list of fields from the settings file. Entries that are broken are
// left out, and so are repeats (the same key, or the same name in other
// letters). A list that is not a list at all gives the fallback. An empty list
// is fine: it means "new characters start with no fields in this sheet".
function sanitizeFieldList(
    value: unknown,
    fallback: DefaultFieldDefinition[],
): DefaultFieldDefinition[] {
    if (!Array.isArray(value)) {
        return fallback;
    }

    const cleanFields: DefaultFieldDefinition[] = [];

    for (const entry of value) {
        if (typeof entry !== "object" || entry === null) {
            continue;
        }

        const candidate = entry as Partial<
            Record<keyof DefaultFieldDefinition, unknown>
        >;
        if (
            typeof candidate.key !== "string" ||
            typeof candidate.label !== "string"
        ) {
            continue;
        }

        const key = candidate.key.trim();
        const label = candidate.label.trim();
        const isRepeat = cleanFields.some(
            (field) =>
                field.key === key ||
                field.label.toLowerCase() === label.toLowerCase(),
        );
        if (key === "" || label === "" || isRepeat) {
            continue;
        }

        cleanFields.push({ key, label, isCustom: candidate.isCustom === true });
    }

    return cleanFields;
}

// A settings file can be edited by hand, so every value is checked.
// A missing or broken value falls back to its default instead of breaking the app.
function sanitizeSettings(parsedJson: unknown): AppSettings {
    if (typeof parsedJson !== "object" || parsedJson === null) {
        return DEFAULT_SETTINGS;
    }

    const candidate = parsedJson as Partial<Record<keyof AppSettings, unknown>>;

    return {
        schemaVersion: CURRENT_SETTINGS_SCHEMA_VERSION,
        isAutosaveEnabled:
            typeof candidate.isAutosaveEnabled === "boolean"
                ? candidate.isAutosaveEnabled
                : DEFAULT_SETTINGS.isAutosaveEnabled,
        autosaveDelaySeconds:
            typeof candidate.autosaveDelaySeconds === "number" &&
            Number.isFinite(candidate.autosaveDelaySeconds)
                ? snapToAllowedDelay(candidate.autosaveDelaySeconds)
                : DEFAULT_SETTINGS.autosaveDelaySeconds,
        confirmBeforeDeleting:
            typeof candidate.confirmBeforeDeleting === "boolean"
                ? candidate.confirmBeforeDeleting
                : DEFAULT_SETTINGS.confirmBeforeDeleting,
        defaultExportFormat:
            candidate.defaultExportFormat === "plain-text" ||
            candidate.defaultExportFormat === "json"
                ? candidate.defaultExportFormat
                : DEFAULT_SETTINGS.defaultExportFormat,
        characterSortOrder:
            candidate.characterSortOrder === "name" ||
            candidate.characterSortOrder === "last-edited"
                ? candidate.characterSortOrder
                : DEFAULT_SETTINGS.characterSortOrder,
        defaultPersonalityFields: sanitizeFieldList(
            candidate.defaultPersonalityFields,
            DEFAULT_SETTINGS.defaultPersonalityFields,
        ),
        defaultContextFields: sanitizeFieldList(
            candidate.defaultContextFields,
            DEFAULT_SETTINGS.defaultContextFields,
        ),
    };
}

// Loads the settings of a folder. A folder without a settings file simply
// gets the defaults. A file that is not valid JSON throws an error, so the
// user hears about it instead of the app quietly ignoring their file.
export async function loadSettings(
    settingsFolderPath: string,
): Promise<AppSettings> {
    const fileText = await readSettingsFileText(settingsFolderPath);
    if (fileText === null) {
        return DEFAULT_SETTINGS;
    }

    return sanitizeSettings(JSON.parse(fileText));
}

export async function writeSettings(
    settingsFolderPath: string,
    settings: AppSettings,
): Promise<void> {
    // The 2 makes the file indented for easier manual read/write
    await invoke("write_settings_file", {
        settingsFolder: settingsFolderPath,
        jsonText: JSON.stringify(settings, null, 2),
    })
}