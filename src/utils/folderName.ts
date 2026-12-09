// Turns a character name into a safe folder name,
// e.g. "Aria the Bard!" becomes "aria-the-bard".

function turnNameIntoSlug(characterName: string): string {
    const slug = characterName
        .normalize("NFD") // split é into e plus an accent mark
        .replace(/[̀-ͯ]/g, "") // ...then remove the accent marks
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, "-") // anything that is not a letter or digit becomes "-"
        .replace(/^-+|-+$/g, "") // no dashes at the start or end
    
    // A name made only of symbols or non-latin letters leaves nothing behind.
    return slug === "" ? "character" : slug;
}

// Makes sure no two characters share a folder: "aria", "aria-2", "aria-3"
export function createUniqueFolderName(
    characterName: string,
    alreadyUsedFolderNames: string[],
): string {
    const baseFolderName = turnNameIntoSlug(characterName);

    let candidateFolderName = baseFolderName;
    let numberSuffix = 2;

    while (alreadyUsedFolderNames.includes(candidateFolderName)) {
        candidateFolderName = `${baseFolderName}-${numberSuffix}`;
        numberSuffix += 1;
    }

    return candidateFolderName;
}