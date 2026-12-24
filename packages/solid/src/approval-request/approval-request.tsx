import { createEffect, createSignal, createUniqueId, merge, omit, onSettled, Show } from "solid-js";
import type { JSX } from "@solidjs/web";
import { announce, approvalRequestMessages, muteLiveRegion, type SpecProps } from "@culmen/core";
import type spec from "@culmen/core/specs/approval-request";
import { warningIcon } from "@culmen/icons";
import { Icon } from "../icon/icon.tsx";
import { useMessages } from "../locale/locale.tsx";

type ApprovalRequestSpecProps = SpecProps<typeof spec>;

export type ApprovalRisk = NonNullable<ApprovalRequestSpecProps["risk"]>;

export interface ApprovalRequestProps
  extends
    ApprovalRequestSpecProps,
    Omit<JSX.HTMLAttributes<HTMLElement>, keyof ApprovalRequestSpecProps | "title"> {
  title: string;
  approveLabel?: string;
  denyLabel?: string;
  undoLabel?: string;
  reviseLabel?: string;
  alwaysAllowLabel?: string;
  onApprove: () => void;
  onDeny: () => void;
  onRevise?: () => void;
  onAlwaysAllow?: () => void;
  children?: JSX.Element;
}

export function ApprovalRequest(props: ApprovalRequestProps) {
  const { t } = useMessages(approvalRequestMessages);
  const merged = merge(
    {
      risk: "low",
      undo: "unknown",
    } as const,
    props,
  );
  const rest = omit(
    merged,
    "risk",
    "undo",
    "undoLabel",
    "reviseLabel",
    "onRevise",
    "title",
    "approveLabel",
    "denyLabel",
    "alwaysAllowLabel",
    "onApprove",
    "onDeny",
    "onAlwaysAllow",
    "class",
    "children",
  );
  const titleId = createUniqueId();
  const [confirming, setConfirming] = createSignal(false);
  const armed = () => confirming() && merged.risk === "high";
  let title!: HTMLParagraphElement;
  let details!: HTMLDivElement;
  const disarm = () => {
    setConfirming(false);
  };
  createEffect(() => [merged.title, merged.risk, merged.undo, merged.onApprove], disarm);
  onSettled(() => muteLiveRegion(title));
  createEffect(
    () => merged.title,
    (text) =>
      announce(text, {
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
  const approve = (event: MouseEvent & { currentTarget: HTMLButtonElement }) => {
    if (merged.risk === "high") {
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
      data-confirming={armed() ? "" : undefined}
      aria-labelledby={titleId}
    >
      <Icon class="culmen-approval-request__icon" icon={warningIcon} decorative />
      <p class="culmen-approval-request__title" id={titleId} role="status" ref={title}>
        {merged.title}
        <Show when={armed()}>
          {" "}
          <span class="culmen-approval-request__prompt">{t("approvalRequest.confirmPrompt")}</span>
        </Show>
      </p>
      <div class="culmen-approval-request__details" ref={details}>
        {merged.children}
      </div>
      <Show when={undoLabel()}>
        {(label) => <p class="culmen-approval-request__undo">{label()}</p>}
      </Show>
      <div class="culmen-approval-request__actions">
        <button
          class="culmen-approval-request__approve"
          type="button"
          onClick={approve}
          onKeyDown={(event) => {
            if (event.repeat && event.key === "Enter") event.preventDefault();
          }}
          onBlur={disarm}
        >
          {armed() ? confirmLabel() : approveLabel()}
          <Show when={merged.risk === "high"}>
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
        <Show when={merged.risk === "low" && merged.onAlwaysAllow}>
          {(onAlwaysAllow) => (
            <button
              class="culmen-approval-request__always"
              type="button"
              onClick={() => onAlwaysAllow()()}
            >
              {merged.alwaysAllowLabel ?? t("approvalRequest.alwaysAllow")}
            </button>
          )}
        </Show>
      </div>
    </section>
  );
}
