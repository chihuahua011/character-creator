import { DEFAULT_AVATAR_CROP } from "../utils/avatarCrop";
import type { AvatarCrop } from "../types/character";
import "./CroppedImage.scss";

interface CroppedImageProps {
    imageUrl: string;
    // null shows the middle of the picture
    crop: AvatarCrop | null;
    sizeInPixels: number;
    alt: string;
    // true: a circle (the avatar), false: a square (the crop dialog's window)
    isRound: boolean;
    // Called once the picture is loaded, with its width divided by its height
    onImageLoaded?: (aspectRatio: number) => void;
}

// Shows one part of a picture inside a square or round window.
//
// The trick: the <img> is made `zoom` times as big as the window, and
// `object-fit: cover` makes the picture fill that box without stretching.
// `object-position` and `left`/`top` then slide it around by `focusX` and
// `focusY`. The window (overflow: hidden) shows what is left in view.
// None of this needs to know how big the picture is.
function CroppedImage({
    imageUrl,
    crop,
    sizeInPixels,
    alt,
    isRound,
    onImageLoaded,
}: CroppedImageProps) {
    const { zoom, focusX, focusY } = crop ?? DEFAULT_AVATAR_CROP;

    return (
        <div
            className={
                isRound ? "cropped-image cropped-image--round" : "cropped-image"
            }
            style={{ width: sizeInPixels, height: sizeInPixels }}
        >
            <img
                className="cropped-image__picture"
                src={imageUrl}
                alt={alt}
                // Stops the browser from starting its own "drag the picture
                // away" when the user drags it to move the crop.
                draggable={false}
                style={{
                    width: `${zoom * 100}%`,
                    height: `${zoom * 100}%`,
                    // Percentages here are relative to the window's size.
                    left: `${-focusX * (zoom - 1) * 100}%`,
                    top: `${-focusY * (zoom - 1) * 100}%`,
                    objectPosition: `${focusX * 100}% ${focusY * 100}%`,
                }}
                onLoad={(event) => {
                    const { naturalWidth, naturalHeight } = event.currentTarget;
                    if (naturalHeight > 0) {
                        onImageLoaded?.(naturalWidth / naturalHeight);
                    }
                }}
            />
        </div>
    )
}

export default CroppedImage;