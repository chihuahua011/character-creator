import type { AppError } from "../types/appError";
import "./ErrorBanner.scss";

interface ErrorBannerProps {
    errors: AppError[];
    onDismissClicked: (topic: string) => void;
}

// The red box at the top of the screen. Every problem has a Dismiss button,
// and a problem also goes away on its own once the same kind of action works
// again (for example a save that failed and then succeeds).
function ErrorBanner({ errors, onDismissClicked }: ErrorBannerProps) {
    if (errors.length === 0) {
        return null;
    }

    return (
        // role="alert" makes screen readers announce the message when it appears.
        <div className="error-banner" role="alert">
            {errors.map((error) => (
                <div className="error-banner__item" key={error.topic}>
                    <div className="error-banner__text">
                        <p className="error-banner__message">{error.message}</p>
                        {error.detail !== "" && (
                            <p className="error-banner__detail">
                                Details: {error.detail}
                            </p>
                        )}
                    </div>
                    <button
                        className="button-secondary"
                        onClick={() => onDismissClicked(error.topic)}
                    >
                        Dismiss
                    </button>
                </div>
            ))}
        </div>
    );
}

export default ErrorBanner;
