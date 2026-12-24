"use client";

import { captionLines, captionsMessages } from "@culmen/core";
import { memo } from "react";
import { classes } from "../classes.ts";
import { useMessages } from "../locale/locale.tsx";
import type { CaptionsProps } from "./types.ts";

interface LineProps {
  from: string;
  author: string | undefined;
  text: string;
}

const Line = memo(function Line({ from, author, text }: LineProps) {
  const { t } = useMessages(captionsMessages);
  return (
    <p className="culmen-captions__line" data-from={from}>
      <span className="culmen-captions__name">
        {author ?? t(from === "user" ? "captions.you" : "captions.agent")}
      </span>
      <span className="culmen-captions__text">
        <span>{text}</span>
      </span>
    </p>
  );
});

export function Captions({ messages, className, ...rest }: CaptionsProps) {
  const { t } = useMessages(captionsMessages);
  return (
    <div
      role="group"
      aria-label={t("captions.label")}
      {...rest}
      className={classes("culmen-captions", className)}
    >
      {captionLines(messages).map((line) => (
        <Line key={line.id} from={line.from} author={line.author} text={line.text} />
      ))}
    </div>
  );
}
