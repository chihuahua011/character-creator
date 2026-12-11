import { formatTokenCount } from "../utils/tokenCounter";
import "./TokenCount.scss";

interface TokenCountProps {
    count: number;
    // Optional text in front of the number, e.g. "This sheet:"
    label?: string;
}

function TokenCount({ count, label }: TokenCountProps) {
    return (
        <span
            className="token-count"
            title="An estimate. Every chatbot counts tokens a little differently."
        >
            {label !== undefined && `${label} `}
            {formatTokenCount(count)}
        </span>
    )
}

export default TokenCount;