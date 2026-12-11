// Turns a character into the text the user copies from the Export tab.
//
// Everything here is a "pure function": it only looks at the character it is
// given and changes nothing. That keeps it easy to read, and a later
// "export to file" feature can reuse it without any changes.

import type { Character, CharacterField, Greeting } from "../types/character";

export type ExportFormat = "plain-text" | "json";

// Fields the user left empty are never exported
function getFilledFields(fields: CharacterField[]): CharacterField[] {
    return fields.filter((field) => field.value.trim() !== "");
}

// Adds a value to an object under a name that is not taken yet.
// Two fields can end up with the same name (for example a custom field called "Name"),
// and the second one would silently replace the first.
// This turns the second into "Name (2)" instead, so nothing is lost.
function addEntryWithUniqueKey(
    target: Record<string, string>,
    wantedKey: string,
    value: string,
): void {
    let key = wantedKey;
    let numberSuffix = 2;

    while (key in target) {
        key = `${wantedKey} (${numberSuffix})`;
        numberSuffix += 1;
    }

    target[key] = value;
}

// ---------- the two sheets as plain text ----------

// Each filled field becomes a [Header] line followed by its text, with a
// blank line between fields.
function formatFieldsAsPlainText(fields: CharacterField[]): string {
    return getFilledFields(fields)
        .map((field) => `[${field.label}]\n${field.value.trim()}`)
        .join("\n\n");
}

// ---------- the two sheets as JSON-ready objects ----------

// The field labels become the keys: { "Appearance": "Tall, silver hair." }
function buildFieldsObject(fields: CharacterField[]): Record<string, string> {
    const fieldsObject: Record<string, string> = {};

    for (const field of getFilledFields(fields)) {
        addEntryWithUniqueKey(fieldsObject, field.label, field.value.trim());
    }

    return fieldsObject;
}

// In JSON the character's name is included (not in plain text)
function buildPersonalityObject(character: Character): Record<string, string> {
    const personalityObject: Record<string, string> = {};

    if (character.name.trim() !== "") {
        personalityObject["Name"] = character.name.trim();
    }

    for (const [label, value] of Object.entries(buildFieldsObject(character.personalityFields))) {
        addEntryWithUniqueKey(personalityObject, label, value);
    }

    return personalityObject;
}

function stringifyAsJson(value: unknown): string {
    // The 2 makes the JSON indented
    return JSON.stringify(value, null, 2);
}

// ---------- what the Export tab uses ----------

// Returns "" when there is nothing to export, so the screen can show a message.
export function formatPersonalitySheet(character: Character, format: ExportFormat): string {
    if (format === "plain-text") {
        return formatFieldsAsPlainText(character.personalityFields);
    }

    const personalityObject = buildPersonalityObject(character);
    return Object.keys(personalityObject).length === 0 ? "" : stringifyAsJson(personalityObject);
}

export function formatContextSheet(character: Character, format: ExportFormat): string {
    if (format === "plain-text") {
        return formatFieldsAsPlainText(character.contextFields);
    }

    const contextObject = buildFieldsObject(character.contextFields);
    return Object.keys(contextObject).length === 0 ? "" : stringifyAsJson(contextObject);
}

// Greetings without any text are skipped. Their text is left exactly as typed
// (raw markdown), because that is what the user pastes
export function getFilledGreetings(character: Character): Greeting[] {
    return character.greetings.filter((greeting) => greeting.text.trim() !== "");
}

// Everything in one text, for the "copy everything" button
export function formatEverything(character: Character, format: ExportFormat): string {
    const greetingTexts = getFilledGreetings(character).map((greeting) => greeting.text);

    if (format === "json") {
        return stringifyAsJson({
            personality: buildPersonalityObject(character),
            context: buildFieldsObject(character.contextFields),
            greetings: greetingTexts,
        });
    }

    // Plain text: a "# Heading" in front of each block that has content.
    // Greetings are separated by a line with three dashes
    const blocks = [
        { heading: "Personality", body: formatPersonalitySheet(character, format) },
        { heading: "Context", body: formatContextSheet(character, format) },
        { heading: "First messages", body: greetingTexts.join("\n\n---\n\n") }
    ];

    return blocks
        .filter((block) => block.body !== "")
        .map((block) => `# ${block.heading}\n\n${block.body}`)
        .join("\n\n");
}