import { splitHidden, type TextKind } from "@culmen/core";

export const ExactText = ({ text, kind = "code" }: { text: string; kind?: TextKind }) =>
  splitHidden(text, kind).map((part, index) =>
    part.code === null ? (
      part.text
    ) : (
      <span key={index} className="culmen-code-block__hidden" data-code={part.code}>
        {part.text}
      </span>
    ),
  );
