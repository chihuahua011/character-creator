// "Context" lets any component read a value without every component in
// between passing it down as a prop. App puts the current settings in here,
// and any component calls useSettings() to read them.
import { createContext, useContext } from "react";
import { DEFAULT_SETTINGS } from "../data/defaultSettings";
import type { AppSettings } from "../types/appSettings";

// The value given here is only used by a component that has no provider above it
export const SettingsContext = createContext<AppSettings>(DEFAULT_SETTINGS);

export function useSettings(): AppSettings {
    return useContext(SettingsContext);
}