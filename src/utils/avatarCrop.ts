// The maths behind the avatar crop.
//
// A crop says which part of the avatar picture is shown inside the round
// avatar. It has three numbers:
//   zoom    1 shows the biggest square that fits in the picture. 2 shows a
//           square half as wide and half as tall (so everything looks twice
//           as big), and so on.
//   focusX  where that square sits along the picture's width:  0 = the very
//           left, 0.5 = the middle, 1 = the very right.
//   focusY  the same for the height: 0 = the very top, 1 = the very bottom.
//
// Example: a tall picture (narrower than it is high) at zoom 1 can only move
// up and down. focusY 0 shows its top, which is where faces usually are.
//
// The picture is never stretched, and the numbers do not depend on the size
// of the picture or of the avatar, so the same crop works everywhere.
import type { AvatarCrop } from "../types/character";

export const MIN_AVATAR_ZOOM = 1;
export const MAX_AVATAR_ZOOM = 3;

// What an avatar without a crop of tits own looks like: the middle of the picture
export const DEFAULT_AVATAR_CROP: AvatarCrop = {
    zoom: 1,
    focusX: 0.5,
    focusY: 0.5,
};

function clamp(value: number, smallest: number, largest: number): number {
    return Math.min(Math.max(value, smallest), largest);
}

// A crop read from a file can be anything. This gives back a valid crop, or
// null when there is no usable crop (the avatar then uses the default look)
export function sanitizeAvatarCrop(value: unknown): AvatarCrop | null {
    if (typeof value !== "object" || value === null) {
        return null;
    }

    const candidate = value as Partial<Record<keyof AvatarCrop, unknown>>;
    const { zoom, focusX, focusY } = candidate;

    if (
        typeof zoom !== "number" ||
        typeof focusX !== "number" ||
        typeof focusY !== "number" ||
        !Number.isFinite(zoom) ||
        !Number.isFinite(focusX) ||
        !Number.isFinite(focusY)
    ) {
        return null;
    }

    return {
        zoom: clamp(zoom, MIN_AVATAR_ZOOM, MAX_AVATAR_ZOOM),
        focusX: clamp(focusX, 0, 1),
        focusY: clamp(focusY, 0, 1),
    }
}

// How far the square can slide over the picture, counted in "square widths".
// aspectRatio is the picture's width divided by its height.
//
// The picture is scaled so that its shorter side is exactly `zoom` squares
// long, which makes the longer side `zoom * aspectRatio` squares (for a wide
// picture) long. The square covers 1 of that, so it can slide over the rest.
// A result of 0 means there is nothing to slide over in that direction.
function getTravel(zoom: number, aspectRatio: number) {
    return {
        horizontal: zoom * Math.max(1, aspectRatio) - 1,
        vertical: zoom * Math.max(1, 1 / aspectRatio) - 1,
    };
}

// Moves the crop because the user dragged the picture. The picture follows the
// mouse, so the square moves the opposite way. windowSizeInPixels is the size
// of the square on screen, because the dragged distance is measured in pixels.
export function panCropByPixels(
    crop: AvatarCrop,
    draggedRightInPixels: number,
    draggedDownInPixels: number,
    windowSizeInPixels: number,
    aspectRatio: number,
): AvatarCrop {
    const travel = getTravel(crop.zoom, aspectRatio);

    return {
        ...crop,
        focusX:
            travel.horizontal > 0
                ? clamp(crop.focusX - draggedRightInPixels / (windowSizeInPixels * travel.horizontal), 0, 1)
                : crop.focusX,
        focusY:
            travel.vertical > 0
                ? clamp(crop.focusY - draggedDownInPixels / (windowSizeInPixels * travel.vertical), 0, 1)
                : crop.focusY,
    };
}

// Moves the square by a fraction of its whole way (used by the arrow keys)
export function moveCropByFraction(
    crop: AvatarCrop,
    horizontalFraction: number,
    verticalFraction: number,
): AvatarCrop {
    return {
        ...crop,
        focusX: clamp(crop.focusX + horizontalFraction, 0, 1),
        focusY: clamp(crop.focusY + verticalFraction, 0, 1),
    };
}

// Changes the zoom while the middle of the square stays on the same spot of
// the picture, so the zoom feels like it comes from the middle of the avatar
// and not from a corner.
export function zoomCrop(
    crop: AvatarCrop,
    newZoom: number,
    aspectRatio: number,
): AvatarCrop {
    const zoom = clamp(newZoom, MIN_AVATAR_ZOOM, MAX_AVATAR_ZOOM);
    const oldTravel = getTravel(crop.zoom, aspectRatio);
    const newTravel = getTravel(zoom, aspectRatio);

    // Lengths of the whole picture, in square widths, before and after
    const oldWidth = crop.zoom * Math.max(1, aspectRatio);
    const newWidth = zoom * Math.max(1, aspectRatio);
    const oldHeight = crop.zoom * Math.max(1, 1 / aspectRatio);
    const newHeight = zoom * Math.max(1, 1 / aspectRatio);

    // Where the middle of the square is, as a fraction of the whole picture
    const centerFractionX = (crop.focusX * oldTravel.horizontal + 0.5) / oldWidth;
    const centerFractionY = (crop.focusY * oldTravel.vertical + 0.5) / oldHeight;

    return {
        zoom,
        focusX: newTravel.horizontal > 0
            ? clamp((centerFractionX * newWidth - 0.5) / newTravel.horizontal, 0, 1)
            : 0.5,
        focusY: newTravel.vertical > 0
            ? clamp((centerFractionY * newHeight - 0.5) / newTravel.vertical, 0, 1)
            : 0.5
    }
}