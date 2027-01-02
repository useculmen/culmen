"use client";

import { handoffIcons, handoffMessages, type HandoffStatus } from "@culmen/core";
import { changeFrom } from "@culmen/core/controls";
import { arrowRightIcon } from "@culmen/icons";
import { useId, useMemo, useRef, useState, type MouseEvent } from "react";
import { Button } from "../button/button.tsx";
import { classes } from "../classes.ts";
import { useFocusReturn } from "../focus-return.ts";
import { Icon } from "../icon/icon.tsx";
import { useMessages } from "../locale/locale.tsx";
import { ignoreHeldEnter } from "../menu/held-enter.ts";
import { mergeRefs } from "../refs.ts";
import { useSpeaker } from "../speak.ts";
import { TextArea } from "../text-area/text-area.tsx";
import type { HandoffChangeDetails, HandoffChangeReason, HandoffProps } from "./types.ts";

export function Handoff({
  title,
  from,
  to,
  description,
  note: givenNote,
  status: givenStatus,
  defaultStatus = "waiting",
  onStatusChange,
  className,
  onFocus,
  onBlur,
  ref,
  ...rest
}: HandoffProps) {
  const { t } = useMessages(handoffMessages);
  const titleId = useId();
  const [ownStatus, setOwnStatus] = useState(defaultStatus);
  const [draft, setDraft] = useState("");
  const [sent, setSent] = useState("");
  const status = givenStatus ?? ownStatus;
  const isMine = to === undefined;
  const isOpen = isMine && (status === "waiting" || status === "running");
  const note = status === "done" ? (givenNote ?? sent) : "";
  const root = useRef<HTMLElement>(null);
  const text = useSpeaker<HTMLParagraphElement>(() => ({}));
  const attach = useMemo(() => mergeRefs(root, ref), [ref]);
  const focus = useFocusReturn(root, status, text);

  const change = (next: HandoffStatus, reason: HandoffChangeReason, event: MouseEvent) => {
    if (event.detail > 1) return;
    const details: HandoffChangeDetails = changeFrom(reason, event.nativeEvent);
    const written = next === "done" ? draft.trim() : "";
    if (written) details.note = written;
    onStatusChange?.(next, details);
    if (details.canceled) return;
    setOwnStatus(next);
    setSent(written);
    setDraft("");
  };

  const statusText = () => {
    if (status !== "waiting" && status !== "running") return t(`handoff.${status}`);
    if (!isMine) return t(`handoff.${status}`, { name: to });
    return t(status === "waiting" ? "handoff.waitingForYou" : "handoff.runningByYou");
  };

  return (
    <section
      {...rest}
      ref={attach}
      onFocus={(event) => {
        focus.enter(event);
        onFocus?.(event);
      }}
      onBlur={(event) => {
        focus.leave();
        onBlur?.(event);
      }}
      className={classes("culmen-handoff", className)}
      aria-labelledby={titleId}
      data-status={status}
    >
      <p className="culmen-handoff__title" id={titleId}>
        {title}
      </p>
      <p className="culmen-handoff__people">
        <span className="culmen-handoff__from">{from}</span>
        <Icon icon={arrowRightIcon} size="sm" label={t("handoff.to")} />
        <span className="culmen-handoff__to">{to ?? t("handoff.you")}</span>
      </p>
      <p className="culmen-handoff__status" role="status" tabIndex={-1} ref={text}>
        <Icon icon={handoffIcons[status]} size="sm" decorative />
        <span>{statusText()}</span>
      </p>
      {description && <p className="culmen-handoff__description">{description}</p>}
      {note && <p className="culmen-handoff__note">{note}</p>}
      {isMine && status === "running" && (
        <div className="culmen-handoff__field">
          <TextArea
            label={t("handoff.note", { name: from })}
            rows={2}
            grow
            submitShortcut={null}
            value={draft}
            onValueChange={setDraft}
          />
        </div>
      )}
      {isOpen && (
        <div className="culmen-handoff__actions">
          <Button
            className="culmen-handoff__primary"
            size="sm"
            onClick={(event) =>
              status === "waiting"
                ? change("running", "take-over-press", event)
                : change("done", "give-back-press", event)
            }
            onKeyDown={ignoreHeldEnter}
          >
            {t(status === "waiting" ? "handoff.accept" : "handoff.giveBack")}
          </Button>
          {status === "waiting" && (
            <Button
              className="culmen-handoff__decline"
              variant="ghost"
              size="sm"
              onClick={(event) => change("denied", "decline-press", event)}
            >
              {t("handoff.decline")}
            </Button>
          )}
        </div>
      )}
    </section>
  );
}
