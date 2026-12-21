import Markdown from "react-markdown";
import remarkBreaks from "remark-breaks";
import { Quote } from "lucide-react";

export function PublicationMarkdown({
  text,
  quotation = false,
}: {
  text: string;
  quotation?: boolean;
}) {
  const content = (
    <div className="markdown">
      <Markdown
        remarkPlugins={[remarkBreaks]}
        skipHtml
        disallowedElements={["img"]}
        components={{
          a: ({ href, children }) =>
            href ? (
              <a href={href} target="_blank" rel="noopener noreferrer nofollow">
                {children}
              </a>
            ) : (
              <>{children}</>
            ),
        }}
      >
        {text}
      </Markdown>
    </div>
  );
  return quotation ? (
    <div className="quotation">
      <Quote fill="currentColor" aria-hidden="true" />
      {content}
    </div>
  ) : (
    content
  );
}
