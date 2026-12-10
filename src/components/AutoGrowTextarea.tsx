import { useLayoutEffect, useRef } from "react";
import "./AutoGrowTextarea.scss";

interface AutoGrowTextareaProps {
  value: string;
  // Read out by screen readers, because the visible label is a separate element.
  accessibleLabel: string;
  placeholder?: string;
  // How many lines tall the box is when it is empty. Defaults to 2.
  minimumRows?: number;
  onValueChanged: (newValue: string) => void;
}

// A text box that gets taller as you type, so you never have to scroll inside it.
function AutoGrowTextarea({
  value,
  accessibleLabel,
  placeholder,
  minimumRows = 2,
  onValueChanged,
}: AutoGrowTextareaProps) {
  // A "ref" is a direct handle to the real <textarea> element on the page.
  const textareaElementRef = useRef<HTMLTextAreaElement>(null);

  // Runs after every change to `value`, before the browser paints the screen,
  // so the user never sees the box at the wrong height.
  useLayoutEffect(() => {
    const textareaElement = textareaElementRef.current;
    if (textareaElement === null) {
      return;
    }

    // Shrink first, otherwise the box could only ever grow and never get smaller.
    textareaElement.style.height = "auto";

    // scrollHeight is the height the text needs. The border is not part of it,
    // so we measure the border (outer height minus inner height) and add it.
    const borderHeight = textareaElement.offsetHeight - textareaElement.clientHeight;
    textareaElement.style.height = `${textareaElement.scrollHeight + borderHeight}px`;
  }, [value]);

  return (
    <textarea
      ref={textareaElementRef}
      className="auto-grow-textarea"
      rows={minimumRows}
      value={value}
      aria-label={accessibleLabel}
      placeholder={placeholder}
      onChange={(event) => onValueChanged(event.target.value)}
    />
  );
}

export default AutoGrowTextarea;
