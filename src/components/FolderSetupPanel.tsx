import type { FolderCheckResult } from "../types/folderCheckResults";
import "./FolderSetupPanel.scss";

// "Props" are the values a parent component hands to a child component
// This list says exactly what FolderSetupPanel needs from App.
interface FolderSetupPanelProps {
    charactersFolderPath: string | null;
    folderCheckResult: FolderCheckResult | null;
    onChooseFolderClicked: () => void;
}

function FolderSetupPanel({
    charactersFolderPath,
    folderCheckResult,
    onChooseFolderClicked,
}: FolderSetupPanelProps) {
    const hasChosenFolder = charactersFolderPath !== null;

    return (
        <section className="folder-setup-panel">
            <h2>Characters folder</h2>
            <p className="folder-setup-panel__description">
                Every character is saved as plain files inside this folder
            </p>

            <p className="folder-setup-panel__path">
                {hasChosenFolder ? charactersFolderPath : "No folder chosen yet"}
            </p>

            {folderCheckResult !== null && (
                <p className={
                    folderCheckResult.isUsable ? "folder-setup-panel__status folder-setup-panel__status--ok" : "folder-setup-panel__status folder-setup-panel__status--error"
                }>
                    {folderCheckResult.message}
                </p>
            )}

            <button onClick={onChooseFolderClicked}>
                {hasChosenFolder ? "Change folder" : "Choose folder"}
            </button>
        </section>
    );
}

export default FolderSetupPanel;