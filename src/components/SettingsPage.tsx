import { useEffect, useState } from "react";
import { BUILT_IN_CONTEXT_FIELDS, BUILT_IN_PERSONALITY_FIELDS } from "../data/defaultSettings";
import {
    askUserToPickFolder,
    checkFolder,
} from "../services/charactersFolderService";
import type {
    AppSettings,
    CharacterSortOrder,
    SettingsFormValues,
} from "../types/appSettings";
import {
    AUTOSAVE_DELAY_SLIDER_MAX_POSITION,
    describeDelay,
    secondsToSliderPosition,
    sliderPositionToSeconds,
} from "../utils/autosaveDelay";
import type { ExportFormat } from "../utils/exportFormatters";
import DefaultFieldsEditor from "./DefaultFieldsEditor";
import "./SettingsPage.scss";

interface SettingsPageProps {
    // The values the app is using right now.
    appliedValues: SettingsFormValues;
    // Set when settings.json exists but could not be read.
    settingsLoadError: string | null;
    // Tries to save. Resolves to an error message, or to null when it worked.
    onSave: (newValues: SettingsFormValues) => Promise<string | null>;
    onCloseClicked: () => void;
    // Lets App know whether leaving this page would throw changes away.
    onHasUnsavedChangesChanged: (hasUnsavedChanges: boolean) => void;
}

// The settings page. Nothing the user changes here takes effect until they
// press "Save settings": the page edits its own copy (the "draft") of the
// values, and only Save hands that copy to the rest of the app.
function SettingsPage({
    appliedValues,
    settingsLoadError,
    onSave,
    onCloseClicked,
    onHasUnsavedChangesChanged,
}: SettingsPageProps) {
    const [draftValues, setDraftValues] = useState<SettingsFormValues>(appliedValues);
    const [folderProblem, setFolderProblem] = useState<string | null>(null);
    const [saveError, setSaveError] = useState<string | null>(null);
    const [justSaved, setJustSaved] = useState(false);
    const [isSaving, setIsSaving] = useState(false);

    // Comparing the two as text is an easy way to ask "is anything different?".
    const appliedValuesAsText = JSON.stringify(appliedValues);
    const hasUnsavedChanges = JSON.stringify(draftValues) !== appliedValuesAsText;

    // When the app's real values change (after Save, or when the settings file
    // finishes loading), the draft starts again from them.
    useEffect(() => {
        setDraftValues(appliedValues);
    }, [appliedValuesAsText]);

    useEffect(() => {
        onHasUnsavedChangesChanged(hasUnsavedChanges);
    }, [hasUnsavedChanges]);

    // When the page closes, nothing is left that could be lost.
    useEffect(() => {
        return () => onHasUnsavedChangesChanged(false);
    }, []);

    // Changes one setting in the draft. The generic <SettingName> makes
    // TypeScript check that the new value has the right type for that setting:
    // changeSetting("isAutosaveEnabled", "yes") is an error.
    function changeSetting<SettingName extends keyof AppSettings> (
        settingName: SettingName,
        newValue: AppSettings[SettingName],
    ) {
        setDraftValues({
            ...draftValues,
            settings: { ...draftValues.settings, [settingName]: newValue },
        });
        setJustSaved(false);
    }

    // Lets the user pick a folder and checks it. Resolves to the path, or to
    // null when the user cancelled or the folder cannot be used.
    async function pickUsableFolder(): Promise<string | null> {
        const chosenFolderPath = await askUserToPickFolder();
        if (chosenFolderPath === null) {
            return null;
        }

        const checkResult = await checkFolder(chosenFolderPath);
        if (!checkResult.isUsable) {
            setFolderProblem(checkResult.message);
            return null;
        }

        setFolderProblem(null);
        return chosenFolderPath;
    }

    // Puts the fields the app comes with back in both sheets (still only in the draft).
    function handleResetFieldsClicked() {
        setDraftValues({
            ...draftValues,
            settings: {
                ...draftValues.settings,
                defaultPersonalityFields: BUILT_IN_PERSONALITY_FIELDS,
                defaultContextFields: BUILT_IN_CONTEXT_FIELDS,
            },
        });
        setJustSaved(false);
    }

    async function handleChangeCharactersFolderClicked() {
        const chosenFolderPath = await pickUsableFolder();
        if (chosenFolderPath !== null) {
            setDraftValues({
                ...draftValues,
                charactersFolderPath: chosenFolderPath,
            });
            setJustSaved(false);
        }
    }

    async function handleChangeSettingsFolderClicked() {
        const chosenFolderPath = await pickUsableFolder();
        if (chosenFolderPath !== null) {
            setDraftValues({
                ...draftValues,
                customSettingsFolderPath: chosenFolderPath,
            });
            setJustSaved(false);
        }
    }

    function handleUseCharactersFolderForSettingsClicked() {
        setDraftValues({ ...draftValues, customSettingsFolderPath: null });
        setFolderProblem(null);
        setJustSaved(false);
    }

    async function handleSaveClicked() {
        setIsSaving(true);
        setSaveError(null);

        const errorMessage = await onSave(draftValues);

        setIsSaving(false);
        setSaveError(errorMessage);
        setJustSaved(errorMessage === null);
    }

    function handleDiscardClicked() {
        setDraftValues(appliedValues);
        setFolderProblem(null);
        setSaveError(null);
        setJustSaved(false);
    }

    const { settings: draftSettings } = draftValues;
    const settingsFolderPath =
        draftValues.customSettingsFolderPath ??
        draftValues.charactersFolderPath;
    const isSettingsFileInCharactersFolder =
        draftValues.customSettingsFolderPath === null;

    return (
        <section className="settings-page">
            <header className="settings-page__header">
                <h2>Settings</h2>
                <button className="button-secondary" onClick={onCloseClicked}>
                    Close
                </button>
            </header>

            <p className="settings-page__hint">
                Changes only take effect after you press "Save settings".
            </p>

            {settingsLoadError !== null && (
                <p className="settings-page__message settings-page__message--error">
                    {settingsLoadError}
                </p>
            )}

            <div className="settings-page__section">
                <h3>Saving</h3>

                <label className="settings-page__row">
                    <input
                        type="checkbox"
                        checked={draftSettings.isAutosaveEnabled}
                        onChange={(event) =>
                            changeSetting(
                                "isAutosaveEnabled",
                                event.target.checked,
                            )
                        }
                    />
                    Save changes automatically
                </label>

                <label
                    className={
                        draftSettings.isAutosaveEnabled
                            ? "settings-page__slider"
                            : "settings-page__slider settings-page__slider--disabled"
                    }
                >
                    <span>
                        Autosave delay:{" "}
                        <strong>
                            {describeDelay(draftSettings.autosaveDelaySeconds)}
                        </strong>
                    </span>
                    <input
                        type="range"
                        min={0}
                        max={AUTOSAVE_DELAY_SLIDER_MAX_POSITION}
                        step={1}
                        disabled={!draftSettings.isAutosaveEnabled}
                        value={secondsToSliderPosition(
                            draftSettings.autosaveDelaySeconds,
                        )}
                        onChange={(event) =>
                            changeSetting(
                                "autosaveDelaySeconds",
                                sliderPositionToSeconds(
                                    Number(event.target.value),
                                ),
                            )
                        }
                    />
                    <span className="settings-page__slider-scale">
                        <span>0.5 s</span>
                        <span>10 s</span>
                    </span>
                </label>

                <p className="settings-page__hint">
                    {draftSettings.isAutosaveEnabled
                        ? "The file is written this long after your last edit."
                        : "Autosave is off: use the Save button of a character, Save all, or Ctrl+S. Characters with unsaved changes are marked with a dot in the list."}
                </p>
            </div>

            <div className="settings-page__section">
                <h3>Behaviour</h3>

                <label className="settings-page__row">
                    <input
                        type="checkbox"
                        checked={draftSettings.confirmBeforeDeleting}
                        onChange={(event) =>
                            changeSetting(
                                "confirmBeforeDeleting",
                                event.target.checked,
                            )
                        }
                    />
                    Ask before deleting a character, a field or a first message
                </label>

                <label className="settings-page__row">
                    Default export format
                    <select
                        value={draftSettings.defaultExportFormat}
                        onChange={(event) =>
                            changeSetting(
                                "defaultExportFormat",
                                event.target.value as ExportFormat,
                            )
                        }
                    >
                        <option value="plain-text">Plain text</option>
                        <option value="json">JSON</option>
                    </select>
                </label>

                <label className="settings-page__row">
                    Order of the character list
                    <select
                        value={draftSettings.characterSortOrder}
                        onChange={(event) =>
                            changeSetting(
                                "characterSortOrder",
                                event.target.value as CharacterSortOrder,
                            )
                        }
                    >
                        <option value="name">By name</option>
                        <option value="last-edited">Last edited first</option>
                    </select>
                </label>
            </div>

            <div className="settings-page__section">
                <h3>Fields of new characters</h3>
                <p className="settings-page__hint">
                    The fields a newly created character starts with. Characters you already
                    have keep their own fields. In a character, the fields you add here can
                    be removed, the fields the app came with cannot.
                </p>

                <DefaultFieldsEditor
                    title="Personality sheet"
                    fields={draftSettings.defaultPersonalityFields}
                    onFieldsChanged={(newFields) =>
                        changeSetting("defaultPersonalityFields", newFields)
                    }
                />
                <DefaultFieldsEditor
                    title="Context sheet"
                    fields={draftSettings.defaultContextFields}
                    onFieldsChanged={(newFields) =>
                        changeSetting("defaultContextFields", newFields)
                    }
                />

                <button className="button-secondary" onClick={handleResetFieldsClicked}>
                    Reset to the built-in fields
                </button>
            </div>

            <div className="settings-page__section">
                <h3>Storage</h3>

                <p className="settings-page__label">Characters folder</p>
                <p className="settings-page__path">
                    {draftValues.charactersFolderPath ?? "No folder chosen yet"}
                </p>
                <button
                    className="button-secondary"
                    onClick={handleChangeCharactersFolderClicked}
                >
                    {draftValues.charactersFolderPath === null
                        ? "Choose folder"
                        : "Change folder"}
                </button>
                <p className="settings-page__hint">
                    Changing the folder only points the app at the new one.
                    Existing characters are not moved or copied.
                </p>

                <p className="settings-page__label">Settings file</p>
                <p className="settings-page__path">
                    {settingsFolderPath === null
                        ? "Choose a characters folder first"
                        : `${settingsFolderPath}/settings.json`}
                </p>
                <div className="settings-page__button-row">
                    <button
                        className="button-secondary"
                        onClick={handleChangeSettingsFolderClicked}
                    >
                        Choose another folder
                    </button>
                    {!isSettingsFileInCharactersFolder && (
                        <button
                            className="button-secondary"
                            onClick={
                                handleUseCharactersFolderForSettingsClicked
                            }
                        >
                            Use the characters folder
                        </button>
                    )}
                </div>
                <p className="settings-page__hint">
                    Tip: keep the settings file in your characters folder, so
                    your settings travel together with your characters.
                </p>

                {folderProblem !== null && (
                    <p className="settings-page__message settings-page__message--error">
                        {folderProblem}
                    </p>
                )}
            </div>

            <footer className="settings-page__footer">
                <button
                    disabled={
                        !hasUnsavedChanges ||
                        isSaving ||
                        draftValues.charactersFolderPath === null
                    }
                    onClick={handleSaveClicked}
                >
                    Save settings
                </button>
                <button
                    className="button-secondary"
                    disabled={!hasUnsavedChanges || isSaving}
                    onClick={handleDiscardClicked}
                >
                    Discard changes
                </button>
                {hasUnsavedChanges && (
                    <span className="settings-page__status">
                        You have unsaved changes
                    </span>
                )}
                {justSaved && !hasUnsavedChanges && (
                    <span className="settings-page__status settings-page__status--ok">
                        Settings saved
                    </span>
                )}
                {saveError !== null && (
                    <span className="settings-page__status settings-page__status--error">
                        {saveError}
                    </span>
                )}
            </footer>
        </section>
    );
}

export default SettingsPage;