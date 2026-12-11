// Estimates how many "tokens" a text takes up.
//
// A token is the unit an AI model reads text in: roughly a word or a piece of
// a word. Chatbots limit how many tokens they can remember, so knowing the size
// of a character sheet is useful.
//
// Every model splits text a little differently, and the real tokenizers are
// large libraries, so this is an ESTIMATE. The screen always shows it with a
// "≈" sign. If you ever want exact numbers for one specific model, this is the
// only file that has to change, because everything else calls countApproximateTokens.

// English text averages about 4 characters per token.
const CHARACTER_PER_TOKEN = 4.38;

// Chinese, Japanese and Korean text is different: almost every character is
// its own token (or more). The ranges below are the Unicode blocks for those
// scripts.
const CJK_CHARACTER_PATTERN = /[぀-ヿ㐀-䶿一-鿿가-힯]/g;

export function countApproximateTokens(text: string): number {
    const trimmedText = text.trim();
    if (trimmedText === "") {
        return 0;
    }

    // Array.from splits by real characters, so an emoji counts as 1, not 2.
    const totalCharacterCount = Array.from(trimmedText).length;

    // match() returns null when nothing matches, which "?? []" turns into an empty list
    const cjkCharacterCount = (trimmedText.match(CJK_CHARACTER_PATTERN) ?? []).length;
    const otherCharacterCount = totalCharacterCount - cjkCharacterCount;

    return cjkCharacterCount + Math.ceil(otherCharacterCount / CHARACTER_PER_TOKEN);
}

// "≈ 1,234 tokens", or "≈ 1 token"
export function formatTokenCount(tokenCount: number): string {
    const unit = tokenCount === 1 ? "token" : "tokens";
    return `≈ ${tokenCount.toLocaleString("en-US")} ${unit}`;
}