// The settings a fresh install starts with, and what is used for any setting
// that is missing from (or broken in) settings.json.
import type { AppSettings } from "../types/appSettings";

export const CURRENT_SETTINGS_SCHEMA_VERSION = 1;

export const DEFAULT_SETTINGS: AppSettings = {
    schemaVersion: CURRENT_SETTINGS_SCHEMA_VERSION,
    isAutosaveEnabled: true,
    autosaveDelaySeconds: 0.5,
    confirmBeforeDeleting: true,
    defaultExportFormat: "plain-text",
    characterSortOrder: "name",
};