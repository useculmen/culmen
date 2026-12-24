"use client";

import {
  announce,
  approvalRequestMessages,
  hasHidden,
  muteLiveRegion,
  writeHidden,
} from "@culmen/core";
import { warningIcon } from "@culmen/icons";
import { useEffect, useId, useLayoutEffect, useRef, useState, type MouseEvent } from "react";
import { flushSync } from "react-dom";
import { classes } from "../classes.ts";
import { Button } from "../button/button.tsx";
import { CodeBlock } from "../code-block/code-block.tsx";
import { ExactText } from "../hidden-text.tsx";
import { Icon } from "../icon/icon.tsx";
import { useMessages } from "../locale/locale.tsx";
import { ignoreHeldEnter } from "../menu/held-enter.ts";
import { TextArea } from "../text-area/text-area.tsx";
import type { ApprovalRequestProps } from "./types.ts";

export function ApprovalRequest({
  risk = "low",
  undo = "unknown",
  targetStatus = "current",
  title,
  action: given,
  actionLanguage,
  editable = false,
  approveLabel,
  denyLabel,
  undoLabel,
  outsideContent = [],
  targetLabel,
  reviseLabel,
  alwaysAllowLabel,
  neverAllowLabel,
  rule,
  onApprove,
  onDeny,
  onRevise,
  onAlwaysAllow,
  onNeverAllow,
  className,
  children,
  ...rest
}: ApprovalRequestProps) {
  const { locale, t } = useMessages(approvalRequestMessages);
  const titleId = useId();
  const targetId = useId();
  const hiddenId = useId();
  const ruleId = useId();
  const editedId = useId();
  const [draft, setDraft] = useState<string>();
  const [editing, setEditing] = useState(false);
  const received = JSON.stringify([title, given]);
  const [sent, setSent] = useState(received);
  if (sent !== received) {
    setSent(received);
    setDraft(undefined);
    setEditing(false);
  }
  const action = draft ?? given;
  const edited = draft !== undefined && draft !== given;
  const editButton = useRef<HTMLButtonElement>(null);
  const field = useRef<HTMLTextAreaElement>(null);
  const edit = (open: boolean) => {
    flushSync(() => {
      if (!open && draft?.trim() === "") setDraft(undefined);
      setEditing(open);
    });
    (open ? field : editButton).current?.focus();
  };
  const restore = () => {
    flushSync(() => setDraft(undefined));
    editButton.current?.focus();
  };
  const hidden = hasHidden(action ?? "") || hasHidden([title, rule].join(" "), "prose");
  const [confirming, setConfirming] = useState(false);
  const request = JSON.stringify([title, action, risk, undo, targetStatus]);
  const [asked, setAsked] = useState(request);
  if (asked !== request) {
    setAsked(request);
    setConfirming(false);
  }
  const titleLine = useRef<HTMLParagraphElement>(null);
  const targetLine = useRef<HTMLParagraphElement>(null);
  const details = useRef<HTMLDivElement>(null);
  const refused = targetStatus === "outdated" || targetStatus === "missing";
  const careful = !refused && (risk === "high" || targetStatus === "unknown");
  const always =
    risk === "low" && targetStatus === "current" && !hidden && !edited && !editing && onAlwaysAllow;
  const ruleShown = (always || onNeverAllow) && rule;
  const armed = confirming && careful;
  const prompt = t("approvalRequest.confirmPrompt");
  const approveText = approveLabel ?? t("approvalRequest.approve");
  const confirmText = t("approvalRequest.confirm", { action: approveText });
  const targetText =
    targetStatus === "current" ? undefined : (targetLabel ?? t(`approvalRequest.${targetStatus}`));
  const undoText =
    undoLabel ??
    (undo === "possible"
      ? t("approvalRequest.undoPossible")
      : undo === "impossible"
        ? t("approvalRequest.undoImpossible")
        : undefined);

  useEffect(() => {
    muteLiveRegion(titleLine.current!);
    return announce(writeHidden(title, "prose"), {
      priority: "now",
      level: "quiet",
      topic: `request:${title}`,
      from: titleLine.current!,
    });
  }, [title]);

  useEffect(() => {
    if (!targetText) return;
    muteLiveRegion(targetLine.current!);
    return announce(targetText, {
      priority: "next",
      level: "quiet",
      topic: `target:${targetId}`,
      from: targetLine.current!,
    });
  }, [targetText, targetId]);

  useLayoutEffect(() => {
    if (!armed) return;
    announce(prompt, { priority: "now", level: "quiet", from: titleLine.current! });
    const observer = new MutationObserver(() => flushSync(() => setConfirming(false)));
    observer.observe(details.current!, { childList: true, characterData: true, subtree: true });
    return () => observer.disconnect();
  }, [armed, prompt]);

  const approve = (event: MouseEvent<HTMLButtonElement>) => {
    if (refused || editing) return;
    if (careful) {
      if (event.detail > 1) return;
      if (!confirming) {
        event.currentTarget.focus();
        setConfirming(true);
        return;
      }
    }
    setConfirming(false);
    onApprove(action);
  };

  return (
    <section
      {...rest}
      className={classes("culmen-approval-request", className)}
      data-risk={risk}
      data-undo={undo}
      data-target-status={targetStatus}
      data-confirming={armed ? "" : undefined}
      aria-labelledby={titleId}
    >
      <Icon className="culmen-approval-request__icon" icon={warningIcon} decorative />
      <p className="culmen-approval-request__title" id={titleId} role="status" ref={titleLine}>
        <ExactText text={title} kind="prose" />
        {armed && (
          <>
            {" "}
            <span className="culmen-approval-request__prompt">{prompt}</span>
          </>
        )}
      </p>
      <div className="culmen-approval-request__details" ref={details}>
        {children}
      </div>
      {action !== undefined &&
        (editing ? (
          <TextArea
            ref={field}
            label={t("approvalRequest.editField")}
            description={t("approvalRequest.editHelp")}
            value={action}
            onValueChange={(text) => setDraft(text)}
            spellCheck={false}
            grow
          />
        ) : (
          <CodeBlock
            className="culmen-approval-request__action"
            code={action}
            language={actionLanguage}
            wrap
          />
        ))}
      {editable && action !== undefined && !refused && (
        <div className="culmen-approval-request__edit">
          <Button ref={editButton} size="sm" variant="outline" onClick={() => edit(!editing)}>
            {t(editing ? "approvalRequest.editDone" : "approvalRequest.edit")}
          </Button>
          {edited && !editing && (
            <>
              <span id={editedId}>{t("approvalRequest.edited")}</span>
              <Button size="sm" variant="outline" onClick={restore}>
                {t("approvalRequest.restore")}
              </Button>
            </>
          )}
        </div>
      )}
      {hidden && (
        <p className="culmen-approval-request__hidden" id={hiddenId}>
          {t("approvalRequest.hidden")}
        </p>
      )}
      {risk === "high" && outsideContent.length > 0 && (
        <p className="culmen-approval-request__outside">
          {t("approvalRequest.outside", {
            sources: new Intl.ListFormat(locale, { type: "conjunction" }).format(
              outsideContent.map((source) => writeHidden(source, "prose")),
            ),
          })}
        </p>
      )}
      {targetText && (
        <p className="culmen-approval-request__target" id={targetId} role="status" ref={targetLine}>
          {targetText}
        </p>
      )}
      {undoText && <p className="culmen-approval-request__undo">{undoText}</p>}
      {ruleShown && (
        <p className="culmen-approval-request__rule" id={ruleId}>
          <ExactText text={t("approvalRequest.rule", { rule })} kind="prose" />
        </p>
      )}
      <div className="culmen-approval-request__actions">
        <button
          className="culmen-approval-request__approve"
          type="button"
          aria-describedby={
            [edited && !editing && editedId, hidden && hiddenId, targetText && targetId]
              .filter(Boolean)
              .join(" ") || undefined
          }
          aria-disabled={refused || editing ? "true" : undefined}
          onClick={approve}
          onKeyDown={ignoreHeldEnter}
          onBlur={() => setConfirming(false)}
        >
          {armed ? confirmText : approveText}
          {careful && (
            <span
              className="culmen-approval-request__reserve"
              data-label={confirmText}
              aria-hidden="true"
            />
          )}
        </button>
        <button className="culmen-approval-request__deny" type="button" onClick={() => onDeny()}>
          {denyLabel ?? t("approvalRequest.deny")}
        </button>
        {onRevise && (
          <button
            className="culmen-approval-request__revise"
            type="button"
            onClick={() => onRevise()}
          >
            {reviseLabel ?? t("approvalRequest.revise")}
          </button>
        )}
        {always && (
          <button
            className="culmen-approval-request__always"
            type="button"
            aria-describedby={ruleShown ? ruleId : undefined}
            onClick={() => always()}
          >
            {alwaysAllowLabel ?? t("approvalRequest.alwaysAllow")}
          </button>
        )}
        {onNeverAllow && (
          <button
            className="culmen-approval-request__never"
            type="button"
            aria-describedby={ruleShown ? ruleId : undefined}
            onClick={() => onNeverAllow()}
          >
            {neverAllowLabel ?? t("approvalRequest.neverAllow")}
          </button>
        )}
      </div>
    </section>
  );
}
