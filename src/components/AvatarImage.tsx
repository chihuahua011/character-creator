import { useAvatarImageUrl } from "../hooks/useAvatarImageUrl";
import type { AvatarCrop } from "../types/character";
import CroppedImage from "./CroppedImage";
import "./AvatarImage.scss";

interface AvatarImageProps {
    charactersFolderPath: string;
    folderName: string,
    avatarFileName: string | null,
    // Which part of the picture is shown, or null for the middle of it.
    avatarCrop: AvatarCrop | null,
    characterName: string,
    sizeInPixels: number,
}

// A round picture of the character. Without an image it shows the first
// letter of the character's name instead.
function AvatarImage({
    charactersFolderPath,
    folderName,
    avatarFileName,
    avatarCrop,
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
        <CroppedImage
            imageUrl={imageUrl}
            crop={avatarCrop}
            sizeInPixels={sizeInPixels}
            alt={`${characterName} avatar`}
            isRound={true}
        />
    )
}

export default AvatarImage;