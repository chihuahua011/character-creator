import { useAvatarImageUrl } from "../hooks/useAvatarImageUrl";
import "./AvatarImage.scss";

interface AvatarImageProps {
    charactersFolderPath: string;
    folderName: string,
    avatarFileName: string | null,
    characterName: string,
    sizeInPixels: number,
}

// A round picture of the character. Without an image it shows the first
// letter of the character's name instead.
function AvatarImage({
    charactersFolderPath,
    folderName,
    avatarFileName,
    characterName,
    sizeInPixels,
}: AvatarImageProps) {
    const imageUrl = useAvatarImageUrl(charactersFolderPath, folderName, avatarFileName);

    if (imageUrl === null) {
        const firstLetter = characterName.trim().charAt(0).toUpperCase() || "?";

        return (
            <div
                className="avatar-image avatar-image--placeholder"
                style={{ width: sizeInPixels, height: sizeInPixels, fontSize: sizeInPixels * 0.45 }}
            >
                {firstLetter}
            </div>
        );
    }

    return (
        <img
            className="avatar-image" 
            src={imageUrl} 
            alt={`${characterName} avatar`}
            style={{ width: sizeInPixels, height: sizeInPixels }}
        />
    )
}

export default AvatarImage;