// Loads the settings file whenever its folder changes, and holds the settings
// the whole app is currently using. Writing the file is done by the settings
// page; this hook only needs to be told the new values (applySettings).
import { useEffect, useState } from "react";
import { DEFAULT_SETTINGS } from "../data/defaultSettings";
import { loadSettings } from "../services/settingsService";
import type { AppSettings } from "../types/appSettings";

// Pass null while there is no folder to read from yet.
export function useSavedSettings(settingsFolderPath: string | null) {
    const [settings, setSettings] = useState<AppSettings>(DEFAULT_SETTINGS);
    const [settingsLoadError, setSettingsLoadError] = useState<string | null>(null);

    useEffect(() => {
        // If the folder changes while we are still reading, the answer of the
        // old read must be ignored. This flag is switched on by the cleanup below
        let isOutdated = false;

        async function readSettingsFromFolder() {
            if (settingsFolderPath === null) {
                setSettings(DEFAULT_SETTINGS);
                setSettingsLoadError(null);
                return;
            }

            try {
                const loadedSettings = await loadSettings(settingsFolderPath);
                if (!isOutdated) {
                    setSettings(loadedSettings);
                    setSettingsLoadError(null);
                }
            } catch (error) {
                if (!isOutdated) {
                    setSettings(DEFAULT_SETTINGS);
                    setSettingsLoadError(`The settings file could not be read, so the defaults are used: ${String(error)}`);
                }
            }
        }

        readSettingsFromFolder();

        // React runs this before the effect runs again, and when the app closes.
        return () => {
            isOutdated = true;
        };
    }, [settingsFolderPath]);

    return { settings, settingsLoadError, applySettings: setSettings };
}