import { useEffect, useState } from "react";
import { readAvatarImage } from "../services/avatarService";

// Turns an avatar file on disk into an address an <img> tag can show.
// Returns null while the picture is loading, when there is no avatar,
// or when it could not be read.
export function useAvatarImageUrl(
    charactersFolderPath: string,
    folderName: string,
    avatarFileName: string | null,
): string | null {
    const [imageUrl, setImageUrl] = useState<string | null>(null);

    useEffect(() => {
        if (avatarFileName === null) {
            setImageUrl(null);
            return;
        }

        // Loading is asynchronous. If this effect is replaced (a different avatar, or component disappears)
        // before the picture arrives, the late result has to be thrown away. This flag tracks that.
        let wasReplacedBeforeLoading = false;
        let createdImageUrl: string | null = null;

        async function loadImage(fileName: string) {
            try {
                const imageBytes = await readAvatarImage(charactersFolderPath, folderName, fileName);
                if (wasReplacedBeforeLoading) {
                    return;
                }

                // A Blob is a chink of file data in memory, createObjectUrl gives it
                // a temporary address that <img src="..."> understands.
                createdImageUrl = URL.createObjectURL(new Blob([imageBytes], { type: "image/webp" }));
                setImageUrl(createdImageUrl);
            } catch (error) {
                console.warn(`Could not load the avatar "${fileName}".`, error);
                setImageUrl(null);
            }
        }

        loadImage(avatarFileName);

        // The function returned from an effect is its "cleanup". React calls it
        // before the effect runs again and when the component goes away.
        return () => {
            wasReplacedBeforeLoading = true;
            if (createdImageUrl !== null) {
                URL.revokeObjectURL(createdImageUrl); // free the memory
            }
        };
    }, [charactersFolderPath, folderName, avatarFileName]);

    return imageUrl;
}