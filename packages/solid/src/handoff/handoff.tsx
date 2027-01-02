import { createSignal, createUniqueId, omit, Show, untrack } from "solid-js";
import type { JSX } from "@solidjs/web";
import {
  handoffIcons,
  handoffMessages,
  type ChangeDetails,
  type HandoffStatus,
} from "@culmen/core";
import { arrowRightIcon } from "@culmen/icons";
import { Button } from "../button/button.tsx";
import { callHandler, changeFrom } from "../change.ts";
import { createFocusReturn } from "../focus-return.ts";
import { ignoreHeldEnter } from "../held-enter.ts";
import { Icon } from "../icon/icon.tsx";
import { useMessages } from "../locale/locale.tsx";
import { TextArea } from "../text-area/text-area.tsx";
import { createSpeaker } from "../speaker.ts";

export type HandoffChangeReason = "take-over-press" | "give-back-press" | "decline-press";

export type HandoffChangeDetails = ChangeDetails<HandoffChangeReason> & { note?: string };

export interface HandoffProps extends Omit<
  JSX.HTMLAttributes<HTMLElement>,
  "title" | "children" | "onChange"
> {
  title: string;
  from: string;
  to?: string;
  description?: string;
  note?: string;
  status?: HandoffStatus;
  defaultStatus?: HandoffStatus;
  onStatusChange?: (status: HandoffStatus, details: HandoffChangeDetails) => void;
}

export function Handoff(props: HandoffProps) {
  const { t } = useMessages(handoffMessages);
  const speaker = createSpeaker();
  const rest = omit(
    props,
    "title",
    "from",
    "to",
    "description",
    "note",
    "status",
    "defaultStatus",
    "onStatusChange",
    "class",
    "onFocusIn",
    "onFocusOut",
    "ref",
  );
  const titleId = createUniqueId();
  const [ownStatus, setOwnStatus] = createSignal(untrack(() => props.defaultStatus ?? "waiting"));
  const [draft, setDraft] = createSignal("");
  const [sent, setSent] = createSignal("");
  const status = () => props.status ?? ownStatus();
  const isMine = () => props.to === undefined;
  const isOpen = () => isMine() && (status() === "waiting" || status() === "running");
  const note = () => (status() === "done" ? (props.note ?? sent()) : "");
  let root!: HTMLElement;
  let text!: HTMLParagraphElement;
  const focus = createFocusReturn(
    () => root,
    status,
    () => text,
  );

  const change = (next: HandoffStatus, reason: HandoffChangeReason, event: MouseEvent) => {
    if (event.detail > 1) return;
    const details: HandoffChangeDetails = changeFrom(reason, event);
    const written = next === "done" ? draft().trim() : "";
    if (written) details.note = written;
    props.onStatusChange?.(next, details);
    if (details.canceled) return;
    setOwnStatus(next);
    setSent(written);
    setDraft("");
  };

  const statusText = () => {
    const now = status();
    if (now === "waiting" || now === "running")
      return isMine()
        ? t(now === "waiting" ? "handoff.waitingForYou" : "handoff.runningByYou")
        : t(`handoff.${now}`, { name: props.to! });
    return t(`handoff.${now}`);
  };

  return (
    <section
      {...rest}
      ref={[props.ref, (element) => (root = element)]}
      onFocusIn={(event) => {
        focus.enter(event);
        callHandler(props.onFocusIn, event);
      }}
      onFocusOut={(event) => {
        focus.leave();
        callHandler(props.onFocusOut, event);
      }}
      class={["culmen-handoff", props.class]}
      aria-labelledby={titleId}
      data-status={status()}
    >
      <p class="culmen-handoff__title" id={titleId}>
        {props.title}
      </p>
      <p class="culmen-handoff__people">
        <span class="culmen-handoff__from">{props.from}</span>
        <Icon icon={arrowRightIcon} size="sm" label={t("handoff.to")} />
        <span class="culmen-handoff__to">{props.to ?? t("handoff.you")}</span>
      </p>
      <p
        class="culmen-handoff__status"
        role="status"
        tabindex="-1"
        ref={[(element) => (text = element), speaker]}
      >
        <Icon icon={handoffIcons[status()]} size="sm" decorative />
        <span>{statusText()}</span>
      </p>
      <Show when={props.description}>
        <p class="culmen-handoff__description">{props.description}</p>
      </Show>
      <Show when={note()}>
        <p class="culmen-handoff__note">{note()}</p>
      </Show>
      <Show when={isMine() && status() === "running"}>
        <div class="culmen-handoff__field">
          <TextArea
            label={t("handoff.note", { name: props.from })}
            rows={2}
            grow
            submitShortcut={null}
            value={draft()}
            onValueChange={setDraft}
          />
        </div>
      </Show>
      <Show when={isOpen()}>
        <div class="culmen-handoff__actions">
          <Button
            class="culmen-handoff__primary"
            size="sm"
            onClick={(event) =>
              status() === "waiting"
                ? change("running", "take-over-press", event)
                : change("done", "give-back-press", event)
            }
            onKeyDown={ignoreHeldEnter}
          >
            {t(status() === "waiting" ? "handoff.accept" : "handoff.giveBack")}
          </Button>
          <Show when={status() === "waiting"}>
            <Button
              class="culmen-handoff__decline"
              variant="ghost"
              size="sm"
              onClick={(event) => change("denied", "decline-press", event)}
            >
              {t("handoff.decline")}
            </Button>
          </Show>
        </div>
      </Show>
    </section>
  );
}
