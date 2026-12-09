import { useEffect, useState } from "react";
import FolderSetupPanel from "./components/FolderSetupPanel";
import { askUserToPickFolder, checkFolder, loadSavedFolderPath, saveFolderPath } from "./services/charactersFolderService";
import type { FolderCheckResult } from "./types/folderCheckResults";
import "./App.scss";

function App() {
    const [charactersFolderPath, setCharactersFolderPath] = useState<string | null>(null);
    const [folderCheckResult, setFolderCheckResult] = useState<FolderCheckResult | null>(null);

    // Runs once when the app starts: reload the folder chosen last time.
    useEffect(() => {
        async function restoreSavedFolder() {
            const savedFolderPath = loadSavedFolderPath();
            if (savedFolderPath === null) {
                return;
            }

            setCharactersFolderPath(savedFolderPath);
            setFolderCheckResult(await checkFolder(savedFolderPath));
        }

        restoreSavedFolder();
    }, []);

    // Runs when the user clicks "choose folder" / "change folder"
    async function handleChooseFolderClicked() {
        const chosenFolderPath = await askUserToPickFolder();

        // The user closed the window without choosing anything
        if (chosenFolderPath === null) {
            return;
        }

        const checkResult = await checkFolder(chosenFolderPath);
        setFolderCheckResult(checkResult);

        // Only remember the folder if we can really use it
        if (checkResult.isUsable) {
            setCharactersFolderPath(chosenFolderPath);
            saveFolderPath(chosenFolderPath);
        }
    }

    return (
        <div className="app-layout">
            <aside className="app-layout__sidebar">
                <h1 className="app-layout__title">Character Creator</h1>
                <p className="app-layout__placeholder">The character list will appear here.</p>
            </aside>

            <main className="app-layout__content">
                <FolderSetupPanel 
                    charactersFolderPath={charactersFolderPath}
                    folderCheckResult={folderCheckResult}
                    onChooseFolderClicked={handleChooseFolderClicked}
                />
            </main>
        </div>
    )
}

export default App;