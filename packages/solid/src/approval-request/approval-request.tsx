import {
  createEffect,
  createMemo,
  createSignal,
  createUniqueId,
  For,
  flush,
  merge,
  omit,
  onSettled,
  Show,
} from "solid-js";
import type { JSX } from "@solidjs/web";
import {
  announce,
  approvalChoices,
  approvalRequestMessages,
  hasHidden,
  muteLiveRegion,
  writeHidden,
  type ApprovalChoice,
  type ApprovalPart,
  type SpecProps,
} from "@culmen/core";
import type { ApprovalDecision, ApprovalOption } from "@culmen/core/engines/runs";
import type spec from "@culmen/core/specs/approval-request";
import { warningIcon } from "@culmen/icons";
import { Button } from "../button/button.tsx";
import { CodeBlock } from "../code-block/code-block.tsx";
import { exactText } from "../hidden-text.tsx";
import { Icon } from "../icon/icon.tsx";
import { useMessages } from "../locale/locale.tsx";
import { TextArea } from "../text-area/text-area.tsx";

type ApprovalRequestSpecProps = SpecProps<typeof spec>;

export type ApprovalRisk = NonNullable<ApprovalRequestSpecProps["risk"]>;

export type ApprovalTargetStatus = NonNullable<ApprovalRequestSpecProps["targetStatus"]>;

export type ApprovalStatus = NonNullable<ApprovalRequestSpecProps["status"]>;

export interface ApprovalRequestProps
  extends
    ApprovalRequestSpecProps,
    Omit<JSX.HTMLAttributes<HTMLElement>, keyof ApprovalRequestSpecProps | "title"> {
  title: string;
  action?: string;
  actionLanguage?: string;
  approveLabel?: string;
  denyLabel?: string;
  undoLabel?: string;
  outsideContent?: readonly string[];
  targetLabel?: string;
  reviseLabel?: string;
  alwaysAllowLabel?: string;
  neverAllowLabel?: string;
  rule?: string;
  options?: readonly ApprovalOption[];
  decision?: ApprovalDecision;
  onApprove: (action: string | undefined, optionId?: string) => void;
  onDeny: (optionId?: string) => void;
  onRevise?: (optionId?: string) => void;
  onAlwaysAllow?: () => void;
  onNeverAllow?: () => void;
  onRetry?: () => void;
  children?: JSX.Element;
}

const isLasting = ({ part }: ApprovalChoice) => part === "always" || part === "never";

export function ApprovalRequest(props: ApprovalRequestProps) {
  const { locale, t } = useMessages(approvalRequestMessages);
  const merged = merge(
    {
      risk: "low",
      undo: "unknown",
      targetStatus: "current",
      status: "open",
    } as const,
    props,
  );
  const rest = omit(
    merged,
    "risk",
    "undo",
    "undoLabel",
    "outsideContent",
    "targetStatus",
    "targetLabel",
    "reviseLabel",
    "onRevise",
    "title",
    "action",
    "actionLanguage",
    "editable",
    "approveLabel",
    "denyLabel",
    "alwaysAllowLabel",
    "onApprove",
    "onDeny",
    "onAlwaysAllow",
    "neverAllowLabel",
    "onNeverAllow",
    "rule",
    "status",
    "options",
    "decision",
    "onRetry",
    "class",
    "children",
  );
  const titleId = createUniqueId();
  const targetId = createUniqueId();
  const hiddenId = createUniqueId();
  const ruleId = createUniqueId();
  const editedId = createUniqueId();
  const request = createMemo(() => JSON.stringify([merged.title, merged.action]));
  const [draft, setDraft] = createSignal<string>();
  const [isOpen, setEditing] = createSignal(false);
  const editing = () => isOpen() && !settled();
  const action = () => draft() ?? merged.action;
  const edited = () => draft() !== undefined && draft() !== merged.action;
  let editButton: HTMLButtonElement | undefined;
  let field: HTMLTextAreaElement | undefined;
  const edit = (open: boolean) => {
    if (!open && draft()?.trim() === "") setDraft(undefined);
    setEditing(open);
    flush();
    (open ? field : editButton)?.focus();
  };
  const restore = () => {
    setDraft(undefined);
    flush();
    editButton?.focus();
  };
  const hidden = createMemo(
    () => hasHidden(action() ?? "") || hasHidden([merged.title, merged.rule].join(" "), "prose"),
  );
  const refused = () => merged.targetStatus === "outdated" || merged.targetStatus === "missing";
  const careful = () => !refused() && (merged.risk === "high" || merged.targetStatus === "unknown");
  const [confirming, setConfirming] = createSignal<string>();
  const armed = () => (careful() ? confirming() : undefined);
  const answered = createMemo<{ status: ApprovalStatus; request: string }>((last) =>
    last?.status === merged.status
      ? last
      : {
          status: merged.status,
          request:
            last?.status === "sending" && merged.status === "failed" ? last.request : request(),
        },
  );
  const hasFailed = () => merged.status === "failed" && answered().request === request();
  const retry = () =>
    hasFailed() && !(refused() && merged.decision === "approve") ? merged.onRetry : undefined;
  const settled = () => merged.status === "sending" || retry() !== undefined;
  let title!: HTMLParagraphElement;
  let target!: HTMLParagraphElement;
  let details!: HTMLDivElement;
  let statusLine!: HTMLParagraphElement;
  const disarm = () => {
    setConfirming(undefined);
  };
  createEffect(
    () => [
      merged.title,
      action(),
      merged.risk,
      merged.undo,
      merged.targetStatus,
      merged.status,
      merged.onApprove,
      JSON.stringify([merged.options, merged.approveLabel]),
    ],
    disarm,
  );
  createEffect(
    request,
    () => {
      setDraft(undefined);
      setEditing(false);
    },
    { defer: true },
  );
  onSettled(() => muteLiveRegion(title));
  createEffect(
    () => merged.title,
    (text) =>
      announce(writeHidden(text, "prose"), {
        priority: "now",
        level: "quiet",
        topic: `request:${text}`,
        from: title,
      }),
  );
  createEffect(armed, (waiting) => {
    if (!waiting) return;
    announce(t("approvalRequest.confirmPrompt"), { priority: "now", level: "quiet", from: title });
    const observer = new MutationObserver(disarm);
    observer.observe(details, { childList: true, characterData: true, subtree: true });
    return () => observer.disconnect();
  });
  const statusLabel = () => {
    if (merged.status === "sending") return t("approvalRequest.sending");
    if (!hasFailed()) return undefined;
    return t(
      merged.decision ? `approvalRequest.${merged.decision}Failed` : "approvalRequest.failed",
    );
  };
  createEffect(statusLabel, (text) => {
    if (!text) return;
    muteLiveRegion(statusLine);
    return announce(text, {
      priority: "next",
      level: "brief",
      topic: `answer:${titleId}`,
      from: statusLine,
    });
  });
  const undoLabel = () =>
    merged.undoLabel ??
    (merged.undo === "possible"
      ? t("approvalRequest.undoPossible")
      : merged.undo === "impossible"
        ? t("approvalRequest.undoImpossible")
        : undefined);
  const targetLabel = () => {
    const status = merged.targetStatus;
    return status === "current"
      ? undefined
      : (merged.targetLabel ?? t(`approvalRequest.${status}`));
  };
  createEffect(targetLabel, (text) => {
    if (!text) return;
    muteLiveRegion(target);
    return announce(text, {
      priority: "next",
      level: "quiet",
      topic: `target:${targetId}`,
      from: target,
    });
  });
  const isOffered = (part: ApprovalPart) => {
    if (part === "revise") return merged.onRevise !== undefined;
    if (part === "never") return Boolean(merged.options ?? merged.onNeverAllow);
    if (part !== "always") return true;
    return (
      merged.risk === "low" &&
      merged.targetStatus === "current" &&
      !hidden() &&
      !edited() &&
      !editing() &&
      Boolean(merged.options ?? merged.onAlwaysAllow)
    );
  };
  const choices = createMemo(() => approvalChoices(merged.options, isOffered));
  const rule = () => (choices().some(isLasting) ? merged.rule : undefined);
  const labels = () => ({
    approve: merged.approveLabel,
    deny: merged.denyLabel,
    revise: merged.reviseLabel,
    always: merged.alwaysAllowLabel,
    never: merged.neverAllowLabel,
  });
  const labelOf = ({ part, label }: ApprovalChoice) =>
    label === undefined
      ? (labels()[part] ?? t(`approvalRequest.${part}`))
      : writeHidden(label, "prose");
  const confirmLabel = (choice: ApprovalChoice) =>
    t("approvalRequest.confirm", { action: labelOf(choice) });
  const outside = () => {
    const sources = merged.risk === "high" ? (merged.outsideContent ?? []) : [];
    return sources.length === 0
      ? undefined
      : t("approvalRequest.outside", {
          sources: new Intl.ListFormat(locale(), { type: "conjunction" }).format(
            sources.map((source) => writeHidden(source, "prose")),
          ),
        });
  };
  const approve = (
    { key, id }: ApprovalChoice,
    event: MouseEvent & { currentTarget: HTMLButtonElement },
  ) => {
    if (refused() || editing()) return;
    if (careful()) {
      if (event.detail > 1) return;
      if (confirming() !== key) {
        event.currentTarget.focus();
        setConfirming(key);
        return;
      }
    }
    disarm();
    merged.onApprove(action(), id);
  };
  const press = (
    choice: ApprovalChoice,
    event: MouseEvent & { currentTarget: HTMLButtonElement },
  ) => {
    if (settled()) return;
    const { part, id } = choice;
    if (part === "approve") approve(choice, event);
    else if (part === "deny") merged.onDeny(id);
    else if (part === "revise") merged.onRevise?.(id);
    else if (part === "always")
      if (merged.options) merged.onApprove(action(), id);
      else merged.onAlwaysAllow?.();
    else if (merged.options) merged.onDeny(id);
    else merged.onNeverAllow?.();
  };
  const describedBy = (choice: ApprovalChoice) =>
    (choice.part === "approve"
      ? [edited() && !editing() && editedId, hidden() && hiddenId, targetLabel() && targetId]
      : [isLasting(choice) && rule() && ruleId]
    )
      .filter(Boolean)
      .join(" ") || undefined;
  return (
    <section
      {...rest}
      class={["culmen-approval-request", merged.class]}
      data-risk={merged.risk}
      data-undo={merged.undo}
      data-target-status={merged.targetStatus}
      data-status={merged.status}
      data-confirming={armed() ? "" : undefined}
      aria-labelledby={titleId}
    >
      <Icon class="culmen-approval-request__icon" icon={warningIcon} decorative />
      <p class="culmen-approval-request__title" id={titleId} role="status" ref={title}>
        {exactText(() => merged.title, "prose")}
        <Show when={armed()}>
          {" "}
          <span class="culmen-approval-request__prompt">{t("approvalRequest.confirmPrompt")}</span>
        </Show>
      </p>
      <div class="culmen-approval-request__details" ref={details}>
        {merged.children}
      </div>
      <Show when={action() !== undefined}>
        <Show
          when={editing()}
          fallback={
            <CodeBlock
              class="culmen-approval-request__action"
              code={action()!}
              {...(merged.actionLanguage === undefined ? {} : { language: merged.actionLanguage })}
              wrap
            />
          }
        >
          <TextArea
            ref={(element: HTMLTextAreaElement) => {
              field = element;
            }}
            label={t("approvalRequest.editField")}
            description={t("approvalRequest.editHelp")}
            value={action()!}
            onValueChange={(text) => setDraft(text)}
            spellcheck="false"
            submitShortcut={null}
            grow
          />
        </Show>
      </Show>
      <Show when={merged.editable && action() !== undefined && !refused() && !settled()}>
        <div class="culmen-approval-request__edit">
          <Button
            ref={(element: HTMLButtonElement) => {
              editButton = element;
            }}
            size="sm"
            variant="outline"
            onClick={() => edit(!editing())}
          >
            {t(editing() ? "approvalRequest.editDone" : "approvalRequest.edit")}
          </Button>
          <Show when={edited() && !editing()}>
            <span id={editedId}>{t("approvalRequest.edited")}</span>
            <Button size="sm" variant="outline" onClick={restore}>
              {t("approvalRequest.restore")}
            </Button>
          </Show>
        </div>
      </Show>
      <Show when={hidden()}>
        <p class="culmen-approval-request__hidden" id={hiddenId}>
          {t("approvalRequest.hidden")}
        </p>
      </Show>
      <Show when={outside()}>
        {(label) => <p class="culmen-approval-request__outside">{label()}</p>}
      </Show>
      <Show when={targetLabel()}>
        {(label) => (
          <p class="culmen-approval-request__target" id={targetId} role="status" ref={target}>
            {label()}
          </p>
        )}
      </Show>
      <Show when={undoLabel()}>
        {(label) => <p class="culmen-approval-request__undo">{label()}</p>}
      </Show>
      <Show when={rule()}>
        {(text) => (
          <p class="culmen-approval-request__rule" id={ruleId}>
            {exactText(() => t("approvalRequest.rule", { rule: text() }), "prose")}
          </p>
        )}
      </Show>
      <Show when={statusLabel()}>
        {(label) => (
          <p class="culmen-approval-request__status" role="status" tabindex="-1" ref={statusLine}>
            {label()}
          </p>
        )}
      </Show>
      <Show when={retry()}>
        {(onRetry) => (
          <Button
            class="culmen-approval-request__retry"
            size="sm"
            variant="outline"
            onClick={() => {
              statusLine.focus();
              onRetry()();
            }}
          >
            {t("approvalRequest.retry")}
          </Button>
        )}
      </Show>
      <div class="culmen-approval-request__actions">
        <For each={choices()} keyed={({ key }) => key}>
          {(choice) => (
            <button
              class={`culmen-approval-request__${choice().part}`}
              type="button"
              aria-describedby={describedBy(choice())}
              aria-disabled={
                settled() || (choice().part === "approve" && (refused() || editing()))
                  ? "true"
                  : undefined
              }
              onClick={(event) => press(choice(), event)}
              onKeyDown={(event) => {
                if (event.repeat && event.key === "Enter") event.preventDefault();
              }}
              onBlur={disarm}
            >
              {armed() === choice().key ? confirmLabel(choice()) : labelOf(choice())}
              <Show when={choice().part === "approve" && careful()}>
                <span
                  class="culmen-approval-request__reserve"
                  data-label={confirmLabel(choice())}
                  aria-hidden="true"
                />
              </Show>
            </button>
          )}
        </For>
      </div>
    </section>
  );
}
