import {
  createEffect,
  createMemo,
  createSignal,
  createUniqueId,
  merge,
  omit,
  onSettled,
  Show,
} from "solid-js";
import type { JSX } from "@solidjs/web";
import {
  announce,
  approvalRequestMessages,
  hasHidden,
  muteLiveRegion,
  writeHidden,
  type SpecProps,
} from "@culmen/core";
import type spec from "@culmen/core/specs/approval-request";
import { warningIcon } from "@culmen/icons";
import { CodeBlock } from "../code-block/code-block.tsx";
import { exactText } from "../hidden-text.tsx";
import { Icon } from "../icon/icon.tsx";
import { useMessages } from "../locale/locale.tsx";

type ApprovalRequestSpecProps = SpecProps<typeof spec>;

export type ApprovalRisk = NonNullable<ApprovalRequestSpecProps["risk"]>;

export type ApprovalTargetStatus = NonNullable<ApprovalRequestSpecProps["targetStatus"]>;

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
  onApprove: () => void;
  onDeny: () => void;
  onRevise?: () => void;
  onAlwaysAllow?: () => void;
  onNeverAllow?: () => void;
  children?: JSX.Element;
}

export function ApprovalRequest(props: ApprovalRequestProps) {
  const { locale, t } = useMessages(approvalRequestMessages);
  const merged = merge(
    {
      risk: "low",
      undo: "unknown",
      targetStatus: "current",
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
    "approveLabel",
    "denyLabel",
    "alwaysAllowLabel",
    "onApprove",
    "onDeny",
    "onAlwaysAllow",
    "neverAllowLabel",
    "onNeverAllow",
    "rule",
    "class",
    "children",
  );
  const titleId = createUniqueId();
  const targetId = createUniqueId();
  const hiddenId = createUniqueId();
  const ruleId = createUniqueId();
  const hidden = createMemo(() => hasHidden([merged.title, merged.action, merged.rule].join(" ")));
  const refused = () => merged.targetStatus === "outdated" || merged.targetStatus === "missing";
  const careful = () => !refused() && (merged.risk === "high" || merged.targetStatus === "unknown");
  const [confirming, setConfirming] = createSignal(false);
  const armed = () => confirming() && careful();
  let title!: HTMLParagraphElement;
  let target!: HTMLParagraphElement;
  let details!: HTMLDivElement;
  const disarm = () => {
    setConfirming(false);
  };
  createEffect(
    () => [
      merged.title,
      merged.action,
      merged.risk,
      merged.undo,
      merged.targetStatus,
      merged.onApprove,
    ],
    disarm,
  );
  onSettled(() => muteLiveRegion(title));
  createEffect(
    () => merged.title,
    (text) =>
      announce(writeHidden(text), {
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
  const approveLabel = () => merged.approveLabel ?? t("approvalRequest.approve");
  const confirmLabel = () => t("approvalRequest.confirm", { action: approveLabel() });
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
  const always = () =>
    merged.risk === "low" && merged.targetStatus === "current" && !hidden()
      ? merged.onAlwaysAllow
      : undefined;
  const rule = () => (always() || merged.onNeverAllow ? merged.rule : undefined);
  const outside = () => {
    const sources = merged.risk === "high" ? (merged.outsideContent ?? []) : [];
    return sources.length === 0
      ? undefined
      : t("approvalRequest.outside", {
          sources: new Intl.ListFormat(locale(), { type: "conjunction" }).format(
            sources.map(writeHidden),
          ),
        });
  };
  const approve = (event: MouseEvent & { currentTarget: HTMLButtonElement }) => {
    if (refused()) return;
    if (careful()) {
      if (event.detail > 1) return;
      if (!confirming()) {
        event.currentTarget.focus();
        setConfirming(true);
        return;
      }
    }
    disarm();
    merged.onApprove();
  };
  return (
    <section
      {...rest}
      class={["culmen-approval-request", merged.class]}
      data-risk={merged.risk}
      data-undo={merged.undo}
      data-target-status={merged.targetStatus}
      data-confirming={armed() ? "" : undefined}
      aria-labelledby={titleId}
    >
      <Icon class="culmen-approval-request__icon" icon={warningIcon} decorative />
      <p class="culmen-approval-request__title" id={titleId} role="status" ref={title}>
        {exactText(() => merged.title)}
        <Show when={armed()}>
          {" "}
          <span class="culmen-approval-request__prompt">{t("approvalRequest.confirmPrompt")}</span>
        </Show>
      </p>
      <div class="culmen-approval-request__details" ref={details}>
        {merged.children}
      </div>
      <Show when={merged.action !== undefined}>
        <CodeBlock
          class="culmen-approval-request__action"
          code={merged.action!}
          {...(merged.actionLanguage === undefined ? {} : { language: merged.actionLanguage })}
          wrap
        />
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
            {exactText(() => t("approvalRequest.rule", { rule: text() }))}
          </p>
        )}
      </Show>
      <div class="culmen-approval-request__actions">
        <button
          class="culmen-approval-request__approve"
          type="button"
          aria-describedby={
            [hidden() && hiddenId, targetLabel() && targetId].filter(Boolean).join(" ") || undefined
          }
          aria-disabled={refused() ? "true" : undefined}
          onClick={approve}
          onKeyDown={(event) => {
            if (event.repeat && event.key === "Enter") event.preventDefault();
          }}
          onBlur={disarm}
        >
          {armed() ? confirmLabel() : approveLabel()}
          <Show when={careful()}>
            <span
              class="culmen-approval-request__reserve"
              data-label={confirmLabel()}
              aria-hidden="true"
            />
          </Show>
        </button>
        <button class="culmen-approval-request__deny" type="button" onClick={() => merged.onDeny()}>
          {merged.denyLabel ?? t("approvalRequest.deny")}
        </button>
        <Show when={merged.onRevise}>
          {(onRevise) => (
            <button
              class="culmen-approval-request__revise"
              type="button"
              onClick={() => onRevise()()}
            >
              {merged.reviseLabel ?? t("approvalRequest.revise")}
            </button>
          )}
        </Show>
        <Show when={always()}>
          {(onAlwaysAllow) => (
            <button
              class="culmen-approval-request__always"
              type="button"
              aria-describedby={rule() ? ruleId : undefined}
              onClick={() => onAlwaysAllow()()}
            >
              {merged.alwaysAllowLabel ?? t("approvalRequest.alwaysAllow")}
            </button>
          )}
        </Show>
        <Show when={merged.onNeverAllow}>
          {(onNeverAllow) => (
            <button
              class="culmen-approval-request__never"
              type="button"
              aria-describedby={rule() ? ruleId : undefined}
              onClick={() => onNeverAllow()()}
            >
              {merged.neverAllowLabel ?? t("approvalRequest.neverAllow")}
            </button>
          )}
        </Show>
      </div>
    </section>
  );
}
