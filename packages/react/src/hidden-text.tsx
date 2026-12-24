import { splitHidden } from "@culmen/core";

export const ExactText = ({ text }: { text: string }) =>
  splitHidden(text).map((part, index) =>
    part.code === null ? (
      part.text
    ) : (
      <span key={index} className="culmen-code-block__hidden" data-code={part.code}>
        {part.text}
      </span>
    ),
  );
