// The autosave delay slider has 11 positions: 0 means half a second, and
// every position after that means that many whole seconds (1, 2, ... 10).
// These small functions convert between the slider and the number of seconds.

export const AUTOSAVE_DELAY_SLIDER_MAX_POSITION = 10;

export function sliderPositionToSeconds(sliderPosition: number): number {
    return sliderPosition === 0 ? 0.5 : sliderPosition;
}

export function secondsToSliderPosition(seconds: number): number {
    if (seconds < 1) {
        return 0;
    }

    return Math.min(Math.round(seconds), AUTOSAVE_DELAY_SLIDER_MAX_POSITION);
}

// Turns any number (for example one typed by hand into settings.json) into the
// nearest value the slider can show
export function snapToAllowedDelay(seconds: number): number {
    return sliderPositionToSeconds(secondsToSliderPosition(seconds));
}

// "0.5 seconds", "1 second", "7 seconds"
export function describeDelay(seconds: number): string {
    return seconds === 1 ? "1 second" : `${seconds} seconds`;
}