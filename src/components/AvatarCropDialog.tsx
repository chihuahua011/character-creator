import { useEffect, useRef, useState } from "react";
import { useAvatarImageUrl } from "../hooks/useAvatarImageUrl";
import type { AvatarCrop } from "../types/character";
import { 
    DEFAULT_AVATAR_CROP,
    MAX_AVATAR_ZOOM,
    MIN_AVATAR_ZOOM,
    moveCropByFraction,
    panCropByPixels,
    zoomCrop
} from "../utils/avatarCrop";
import CroppedImage from "./CroppedImage";
import "./AvatarCropDialog.scss";

// The big square in which the user moves the picture, and the small previews
const WINDOW_SIZE_IN_PIXELS = 320;
const LARGE_PREVIEW_SIZE_IN_PIXELS = 96;
const SMALL_PREVIEW_SIZE_IN_PIXELS = 28;

// How far one press of an arrow key moves the crop
const ARROW_KEY_STEP = 0.05;

interface AvatarCropDialogProps {
    charactersFolderPath: string;
    folderName: string;
    avatarFileName: string;
    characterName: string;
    // The crop the character has now, or null if it has none
    initialCrop: AvatarCrop | null;
    onSaveClicked: (crop: AvatarCrop) => void;
    onCancelClicked: () => void;
}

// A window on top of the app where the user chooses which part of the avatar
// picture is shown: drag the picture, and use the slider to zoom. Nothing is
// saved until "Save crop" is pressed
function AvatarCropDialog({
    charactersFolderPath,
    folderName,
    avatarFileName,
    characterName,
    initialCrop,
    onSaveClicked,
    onCancelClicked
}: AvatarCropDialogProps) {
    const imageUrl = useAvatarImageUrl(
        charactersFolderPath,
        folderName,
        avatarFileName,
    );
    const [crop, setCrop] = useState<AvatarCrop>(initialCrop ?? DEFAULT_AVATAR_CROP);

    // The picture's width divided by its height. It is only known once the
    // picture has loaded, and nothing can be moved before that.
    const [aspectRatio, setAspectRatio] = useState<number | null>(null);

    // While the mouse button is held down: where the drag started, and what
    // the crop was at that moment. A ref is used because it changes on every
    // mouse move and nothing on screen has to react to it
    const dragStartRef = useRef<{
        pointerX: number;
        pointerY: number,
        crop: AvatarCrop;
    } | null>(null);

    const windowRef = useRef<HTMLDivElement>(null);

    // Escape closes the window without saving
    useEffect(() => {
        function handleKeyDown(event: KeyboardEvent) {
            if (event.key === "Escape") {
                onCancelClicked();
            }
        }

        document.addEventListener("keydown", handleKeyDown);
        return () => document.removeEventListener("keydown", handleKeyDown);
    }, [onCancelClicked]);

    // Puts the keyboard focus on the picture, so the arrow keys work at once
    useEffect(() => {
        windowRef.current?.focus();
    }, [aspectRatio]);

    const isReady = imageUrl !== null && aspectRatio !== null;

    function handlePointerDown(event: React.PointerEvent<HTMLDivElement>) {
        if (!isReady) {
            return;
        }

        // Makes the window keep reveiving the mouse moves, even when the
        // pointer leaves it while dragging
        event.currentTarget.setPointerCapture(event.pointerId);
        dragStartRef.current = {
            pointerX: event.clientX,
            pointerY: event.clientY,
            crop,
        }
    };

    function handlePointerMove(event: React.PointerEvent<HTMLDivElement>) {
        const dragStart = dragStartRef.current;
        if (dragStart === null || aspectRatio === null) {
            return;
        }

        setCrop(
            panCropByPixels(
                dragStart.crop,
                event.clientX - dragStart.pointerX,
                event.clientY - dragStart.pointerY,
                WINDOW_SIZE_IN_PIXELS,
                aspectRatio,
            ),
        );
    }

    function handlePointerEnded() {
        dragStartRef.current = null;
    }

    function handleWindowKeyDown(event: React.KeyboardEvent<HTMLDivElement>) {
        const arrowMoves: Record<string, [number, number]> = {
            ArrowLeft: [-ARROW_KEY_STEP, 0],
            ArrowRight: [ARROW_KEY_STEP, 0],
            ArrowUp: [0, -ARROW_KEY_STEP],
            ArrowDown: [0, ARROW_KEY_STEP],
        };
        const move = arrowMoves[event.key];
        if (move === undefined) {
            return;
        }

        event.preventDefault(); // the arrow keys must not also scroll the page
        setCrop(moveCropByFraction(crop, move[0], move[1]));
    }

    function handleResetClicked() {
        setCrop(DEFAULT_AVATAR_CROP);
        // The button took the keyboard focus. Give it back to the picture, so
        // the arrow keys keep working
        windowRef.current?.focus();
    }

    function handleZoomChanged(newZoom: number) {
        if (aspectRatio !== null) {
            setCrop(zoomCrop(crop, newZoom, aspectRatio));
        }
    }

    return (
        // The dark layer over the whole app. role="dialog" and aria-modal tell
        // screen readers that this window is what the user is working in.
        <div className="avatar-crop-dialog">
            <div
                className="avatar-crop-dialog__panel"
                role="dialog"
                aria-modal="true"
                aria-label={`Crop the avatar of ${characterName}`}
            >
                <h2 className="avatar-crop-dialog__title">Crop the avatar</h2>
                <p className="avatar-crop-dialog__hint">
                    Drag the picture (or use the arrow keys) and zoom with the
                    slider. Only the part inside the circle is shown.
                </p>

                <div
                    ref={windowRef}
                    className="avatar-crop-dialog__window"
                    style={{
                        width: WINDOW_SIZE_IN_PIXELS,
                        height: WINDOW_SIZE_IN_PIXELS,
                    }}
                    // tabIndex makes the window reachable by keyboard.
                    tabIndex={0}
                    aria-label="Picture. Drag or use the arrow keys to choose the part that is shown."
                    onPointerDown={handlePointerDown}
                    onPointerMove={handlePointerMove}
                    onPointerUp={handlePointerEnded}
                    onPointerCancel={handlePointerEnded}
                    onKeyDown={handleWindowKeyDown}
                >
                    {imageUrl === null ? (
                        <p className="avatar-crop-dialog__loading">
                            Loading the picture...
                        </p>
                    ) : (
                        <CroppedImage
                            imageUrl={imageUrl}
                            crop={crop}
                            sizeInPixels={WINDOW_SIZE_IN_PIXELS}
                            alt=""
                            isRound={false}
                            onImageLoaded={setAspectRatio}
                        />
                    )}
                    {/* Darkens everything outside the circle. It lets the
                        mouse through, so dragging still reaches the window. */}
                    <div className="avatar-crop-dialog__circle-guide" />
                </div>

                <label className="avatar-crop-dialog__zoom">
                    Zoom
                    <input
                        type="range"
                        min={MIN_AVATAR_ZOOM}
                        max={MAX_AVATAR_ZOOM}
                        step={0.01}
                        value={crop.zoom}
                        disabled={!isReady}
                        onChange={(event) =>
                            handleZoomChanged(Number(event.target.value))
                        }
                    />
                </label>

                <div className="avatar-crop-dialog__previews">
                    <span>Preview</span>
                    {imageUrl !== null && (
                        <>
                            <CroppedImage
                                imageUrl={imageUrl}
                                crop={crop}
                                sizeInPixels={LARGE_PREVIEW_SIZE_IN_PIXELS}
                                alt=""
                                isRound={true}
                            />
                            <CroppedImage
                                imageUrl={imageUrl}
                                crop={crop}
                                sizeInPixels={SMALL_PREVIEW_SIZE_IN_PIXELS}
                                alt=""
                                isRound={true}
                            />
                        </>
                    )}
                </div>

                <div className="avatar-crop-dialog__buttons">
                    <button
                        className="button-secondary"
                        onClick={handleResetClicked}
                    >
                        Reset
                    </button>
                    <button
                        className="button-secondary"
                        onClick={onCancelClicked}
                    >
                        Cancel
                    </button>
                    <button
                        disabled={!isReady}
                        onClick={() => onSaveClicked(crop)}
                    >
                        Save crop
                    </button>
                </div>
            </div>
        </div>
    )
}

export default AvatarCropDialog;