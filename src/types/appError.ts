// One problem shown to the user in the red banner at the top of the screen.
export interface AppError {
    // What kind of problem this is, for example "save" or "delete". Only one
    // error per topic is shown at a time, so the same failure repeating (an
    // autosave failing again and again) does not fill the screen.
    topic: string;
    // A sentence a person can understand.
    message: string;
    // The technical text from the system, for when the sentence is not enough.
    detail: string;
}
