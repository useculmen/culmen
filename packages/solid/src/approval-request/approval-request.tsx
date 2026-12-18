import { createUniqueId, merge, omit, Show } from "solid-js";
import type { JSX } from "@solidjs/web";
import type { SpecProps } from "@culmen/core";
import type spec from "@culmen/core/specs/approval-request";

type ApprovalRequestSpecProps = SpecProps<typeof spec>;

export type ApprovalRisk = NonNullable<ApprovalRequestSpecProps["risk"]>;

export interface ApprovalRequestProps
  extends
    ApprovalRequestSpecProps,
    Omit<JSX.HTMLAttributes<HTMLElement>, keyof ApprovalRequestSpecProps | "title"> {
  title: string;
  approveLabel?: string;
  denyLabel?: string;
  alwaysAllowLabel?: string;
  onApprove: () => void;
  onDeny: () => void;
  onAlwaysAllow?: () => void;
  children?: JSX.Element;
}

export function ApprovalRequest(props: ApprovalRequestProps) {
  const merged = merge(
    {
      risk: "low",
      approveLabel: "Allow",
      denyLabel: "Deny",
      alwaysAllowLabel: "Always allow",
    } as const,
    props,
  );
  const rest = omit(
    merged,
    "risk",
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
  return (
    <section
      {...rest}
      class={["culmen-approval-request", merged.class]}
      data-risk={merged.risk}
      aria-labelledby={titleId}
    >
      <p class="culmen-approval-request__title" id={titleId} role="status">
        {merged.title}
      </p>
      <div class="culmen-approval-request__details">{merged.children}</div>
      <div class="culmen-approval-request__actions">
        <button
          class="culmen-approval-request__approve"
          type="button"
          onClick={() => merged.onApprove()}
        >
          {merged.approveLabel}
        </button>
        <button class="culmen-approval-request__deny" type="button" onClick={() => merged.onDeny()}>
          {merged.denyLabel}
        </button>
        <Show when={merged.risk === "low" && merged.onAlwaysAllow}>
          {(onAlwaysAllow) => (
            <button
              class="culmen-approval-request__always"
              type="button"
              onClick={() => onAlwaysAllow()()}
            >
              {merged.alwaysAllowLabel}
            </button>
          )}
        </Show>
      </div>
    </section>
  );
}
