import { createEffect, createMemo, createSignal, omit, Show } from "solid-js";
import type { JSX } from "@solidjs/web";
import {
  coachmarkMessages,
  focusAfterCoachmark,
  marksSeen,
  type ChangeDetails,
} from "@culmen/core";
import { changeFrom } from "../change.ts";
import { ignoreHeldEnter } from "../held-enter.ts";
import { useMessages } from "../locale/locale.tsx";
import type { PopoverSide } from "../popover/popover.tsx";
import type { CoachmarkCard } from "./coachmark-card.tsx";

export interface CoachmarkProps extends Omit<
  JSX.HTMLAttributes<HTMLSpanElement>,
  "children" | "title"
> {
  class?: string;
  children: JSX.Element;
  title: string;
  description: JSX.Element;
  actions?: JSX.Element;
  label?: string;
  side?: PopoverSide;
  open?: boolean;
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean, details: ChangeDetails) => void;
  seen?: boolean;
  defaultSeen?: boolean;
  onSeenChange?: (seen: boolean, details: ChangeDetails) => void;
}

export function Coachmark(props: CoachmarkProps) {
  const { t } = useMessages(coachmarkMessages);
  const rest = omit(
    props,
    "class",
    "children",
    "title",
    "description",
    "actions",
    "label",
    "side",
    "open",
    "defaultOpen",
    "onOpenChange",
    "seen",
    "defaultSeen",
    "onSeenChange",
  );
  const [ownOpen, setOwnOpen] = createSignal<boolean>();
  const [ownSeen, setOwnSeen] = createSignal<boolean>();
  const [loaded, setLoaded] = createSignal<{ Card: typeof CoachmarkCard }>();
  const seen = () => props.seen ?? ownSeen() ?? props.defaultSeen ?? false;
  const open = createMemo(() => !seen() && (props.open ?? ownOpen() ?? props.defaultOpen ?? false));
  let root!: HTMLSpanElement;
  let target!: HTMLSpanElement;
  let dot!: HTMLButtonElement;
  let loading = false;

  const load = () => {
    if (loading) return;
    loading = true;
    import("./coachmark-card.tsx").then(
      ({ CoachmarkCard: Card }) => setLoaded({ Card }),
      () => {
        loading = false;
        setOwnOpen(false);
      },
    );
  };

  createEffect(open, (now) => {
    if (now) load();
  });

  createEffect(seen, (now) => {
    if (now && document.activeElement === dot) focusAfterCoachmark(root, target).focus();
  });

  const nextFocus = () =>
    root.hasAttribute("data-seen") ? focusAfterCoachmark(root, target) : dot;

  const change = (next: boolean, reason: string, event: Event) => {
    const details = changeFrom(reason, event);
    props.onOpenChange?.(next, details);
    if (details.canceled) return;
    setOwnOpen(next);
    if (!next && marksSeen(reason)) {
      const seenDetails = changeFrom(reason, event);
      props.onSeenChange?.(true, seenDetails);
      if (!seenDetails.canceled) setOwnSeen(true);
    }
  };

  const press = (event: MouseEvent) => {
    if (open() && !loaded()) load();
    else change(!open(), "trigger-press", event);
  };

  return (
    <span
      {...rest}
      ref={[(element: HTMLSpanElement) => (root = element), props.ref]}
      class={["culmen-coachmark", props.class]}
      data-seen={seen() ? "" : undefined}
    >
      <span ref={target} class="culmen-coachmark__target">
        {props.children}
      </span>
      <button
        ref={dot}
        class="culmen-coachmark__trigger"
        type="button"
        aria-label={props.label ?? t("coachmark.mark", { title: props.title })}
        aria-haspopup="dialog"
        aria-expanded={open() ? "true" : "false"}
        onPointerEnter={load}
        onFocusIn={load}
        onKeyDown={ignoreHeldEnter}
        onClick={press}
      >
        <span class="culmen-coachmark__mark" />
      </button>
      <Show when={loaded()} keyed>
        {({ Card }) => (
          <Card
            anchor={root}
            dot={dot}
            open={open()}
            title={props.title}
            description={props.description}
            actions={props.actions}
            side={props.side ?? "bottom"}
            nextFocus={nextFocus}
            onClose={(reason, event) => change(false, reason, event)}
          />
        )}
      </Show>
    </span>
  );
}
