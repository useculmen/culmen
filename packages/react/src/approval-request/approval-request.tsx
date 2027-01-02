"use client";

import {
  announce,
  approvalChoices,
  approvalRequestMessages,
  hasHidden,
  muteLiveRegion,
  writeHidden,
  type ApprovalChoice,
  type ApprovalPart,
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
  status = "open",
  options,
  decision,
  onApprove,
  onDeny,
  onRevise,
  onAlwaysAllow,
  onNeverAllow,
  onRetry,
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
  const [isOpen, setEditing] = useState(false);
  const received = JSON.stringify([title, given]);
  const [sent, setSent] = useState(received);
  if (sent !== received) {
    setSent(received);
    setDraft(undefined);
    setEditing(false);
  }
  const [answered, setAnswered] = useState({ status, request: received });
  if (answered.status !== status)
    setAnswered({
      status,
      request: answered.status === "sending" && status === "failed" ? answered.request : received,
    });
  const hasFailed = status === "failed" && answered.request === received;
  const refused = targetStatus === "outdated" || targetStatus === "missing";
  const retry = hasFailed && !(refused && decision === "approve") ? onRetry : undefined;
  const settled = status === "sending" || retry !== undefined;
  const editing = isOpen && !settled;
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
  const [confirming, setConfirming] = useState<string>();
  const request = JSON.stringify([
    title,
    action,
    risk,
    undo,
    targetStatus,
    status,
    options,
    approveLabel,
  ]);
  const [asked, setAsked] = useState(request);
  if (asked !== request) {
    setAsked(request);
    setConfirming(undefined);
  }
  const titleLine = useRef<HTMLParagraphElement>(null);
  const targetLine = useRef<HTMLParagraphElement>(null);
  const statusLine = useRef<HTMLParagraphElement>(null);
  const details = useRef<HTMLDivElement>(null);
  const careful = !refused && (risk === "high" || targetStatus === "unknown");
  const isOffered = (part: ApprovalPart) => {
    if (part === "revise") return onRevise !== undefined;
    if (part === "never") return Boolean(options ?? onNeverAllow);
    if (part !== "always") return true;
    return (
      risk === "low" &&
      targetStatus === "current" &&
      !hidden &&
      !edited &&
      !editing &&
      Boolean(options ?? onAlwaysAllow)
    );
  };
  const choices = approvalChoices(options, isOffered);
  const ruleShown = choices.some(({ part }) => part === "always" || part === "never") && rule;
  const armed = careful ? confirming : undefined;
  const isArmed = armed !== undefined;
  const prompt = t("approvalRequest.confirmPrompt");
  const labels = {
    approve: approveLabel,
    deny: denyLabel,
    revise: reviseLabel,
    always: alwaysAllowLabel,
    never: neverAllowLabel,
  };
  const labelOf = ({ part, label }: ApprovalChoice) =>
    label === undefined
      ? (labels[part] ?? t(`approvalRequest.${part}`))
      : writeHidden(label, "prose");
  const confirmLabel = (choice: ApprovalChoice) =>
    t("approvalRequest.confirm", { action: labelOf(choice) });
  const statusText =
    status === "sending"
      ? t("approvalRequest.sending")
      : hasFailed
        ? t(decision ? `approvalRequest.${decision}Failed` : "approvalRequest.failed")
        : undefined;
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

  useEffect(() => {
    if (!statusText) return;
    muteLiveRegion(statusLine.current!);
    return announce(statusText, {
      priority: "next",
      level: "brief",
      topic: `answer:${titleId}`,
      from: statusLine.current!,
    });
  }, [statusText, titleId]);

  useLayoutEffect(() => {
    if (!isArmed) return;
    announce(prompt, { priority: "now", level: "quiet", from: titleLine.current! });
    const observer = new MutationObserver(() => flushSync(() => setConfirming(undefined)));
    observer.observe(details.current!, { childList: true, characterData: true, subtree: true });
    return () => observer.disconnect();
  }, [isArmed, prompt]);

  const approve = ({ key, id }: ApprovalChoice, event: MouseEvent<HTMLButtonElement>) => {
    if (refused || editing) return;
    if (careful) {
      if (event.detail > 1) return;
      if (confirming !== key) {
        event.currentTarget.focus();
        setConfirming(key);
        return;
      }
    }
    setConfirming(undefined);
    onApprove(action, id);
  };

  const press = (choice: ApprovalChoice, event: MouseEvent<HTMLButtonElement>) => {
    if (settled) return;
    const { part, id } = choice;
    if (part === "approve") approve(choice, event);
    else if (part === "deny") onDeny(id);
    else if (part === "revise") onRevise?.(id);
    else if (part === "always")
      if (options) onApprove(action, id);
      else onAlwaysAllow?.();
    else if (options) onDeny(id);
    else onNeverAllow?.();
  };

  const describedBy = (part: ApprovalPart) =>
    (part === "approve"
      ? [edited && !editing && editedId, hidden && hiddenId, targetText && targetId]
      : [(part === "always" || part === "never") && ruleShown && ruleId]
    )
      .filter(Boolean)
      .join(" ") || undefined;

  return (
    <section
      {...rest}
      className={classes("culmen-approval-request", className)}
      data-risk={risk}
      data-undo={undo}
      data-target-status={targetStatus}
      data-status={status}
      data-confirming={isArmed ? "" : undefined}
      aria-labelledby={titleId}
    >
      <Icon className="culmen-approval-request__icon" icon={warningIcon} decorative />
      <p className="culmen-approval-request__title" id={titleId} role="status" ref={titleLine}>
        <ExactText text={title} kind="prose" />
        {isArmed && (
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
            submitShortcut={null}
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
      {editable && action !== undefined && !refused && !settled && (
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
      {statusText && (
        <p className="culmen-approval-request__status" role="status" tabIndex={-1} ref={statusLine}>
          {statusText}
        </p>
      )}
      {retry && (
        <Button
          className="culmen-approval-request__retry"
          size="sm"
          variant="outline"
          onClick={() => {
            statusLine.current!.focus();
            retry();
          }}
        >
          {t("approvalRequest.retry")}
        </Button>
      )}
      <div className="culmen-approval-request__actions">
        {choices.map((choice) => (
          <button
            key={choice.key}
            className={`culmen-approval-request__${choice.part}`}
            type="button"
            aria-describedby={describedBy(choice.part)}
            aria-disabled={
              settled || (choice.part === "approve" && (refused || editing)) ? "true" : undefined
            }
            onClick={(event) => press(choice, event)}
            onKeyDown={ignoreHeldEnter}
            onBlur={() => setConfirming(undefined)}
          >
            {armed === choice.key ? confirmLabel(choice) : labelOf(choice)}
            {choice.part === "approve" && careful && (
              <span
                className="culmen-approval-request__reserve"
                data-label={confirmLabel(choice)}
                aria-hidden="true"
              />
            )}
          </button>
        ))}
      </div>
    </section>
  );
}
