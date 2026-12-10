import ReactMarkdown from "react-markdown";
import remarkBreaks from "remark-breaks";
import "./MarkdownPreview.scss";

interface MarkdownPreviewProps {
  markdownText: string;
}

// Shows markdown text the way a chat window would display it.
//
// Two safety/behavior notes:
// - react-markdown ignores raw HTML by default, so pasted <script> tags or
//   similar can never run inside the app.
// - remarkBreaks makes a single line break stay a line break. Plain markdown
//   would merge those lines into one paragraph, which is not what people
//   expect from roleplay messages.
function MarkdownPreview({ markdownText }: MarkdownPreviewProps) {
  if (markdownText.trim() === "") {
    return <p className="markdown-preview markdown-preview--empty">Nothing to preview yet.</p>;
  }

  return (
    <div className="markdown-preview">
      <ReactMarkdown remarkPlugins={[remarkBreaks]}>{markdownText}</ReactMarkdown>
    </div>
  );
}

export default MarkdownPreview;
