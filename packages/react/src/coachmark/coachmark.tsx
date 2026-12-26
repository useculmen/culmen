"use client";

import { coachmarkMessages, focusAfterCoachmark, marksSeen } from "@culmen/core";
import { changeFrom } from "@culmen/core/controls";
import {
  useEffect,
  useEffectEvent,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type ComponentType,
  type MouseEvent,
} from "react";
import { classes } from "../classes.ts";
import { useMessages } from "../locale/locale.tsx";
import { ignoreHeldEnter } from "../menu/held-enter.ts";
import { mergeRefs } from "../refs.ts";
import type { CoachmarkCardProps, CoachmarkProps } from "./types.ts";

const loadCard = () => import("./coachmark-card.tsx");

export function Coachmark({
  className,
  children,
  title,
  description,
  actions,
  label,
  side = "bottom",
  open: givenOpen,
  defaultOpen = false,
  onOpenChange,
  seen: givenSeen,
  defaultSeen = false,
  onSeenChange,
  ref,
  ...rest
}: CoachmarkProps) {
  const { t } = useMessages(coachmarkMessages);
  const [ownOpen, setOwnOpen] = useState(defaultOpen);
  const [ownSeen, setOwnSeen] = useState(defaultSeen);
  const [loaded, setLoaded] = useState<{ Card: ComponentType<CoachmarkCardProps> }>();
  const [dot, setDot] = useState<HTMLButtonElement | null>(null);
  const [root, setRoot] = useState<HTMLSpanElement | null>(null);
  const attachRoot = useMemo(() => mergeRefs<HTMLSpanElement | null>(setRoot, ref), [ref]);
  const target = useRef<HTMLSpanElement>(null);
  const loading = useRef(false);
  const seen = givenSeen ?? ownSeen;
  const open = !seen && (givenOpen ?? ownOpen);

  const load = () => {
    if (loading.current) return;
    loading.current = true;
    loadCard().then(
      ({ CoachmarkCard: Card }) => setLoaded({ Card }),
      () => {
        loading.current = false;
        setOwnOpen(false);
      },
    );
  };

  const loadOpen = useEffectEvent(load);
  useEffect(() => {
    if (open) loadOpen();
  }, [open]);

  useLayoutEffect(() => {
    if (seen && root && target.current && document.activeElement === dot)
      focusAfterCoachmark(root, target.current).focus();
  }, [seen, root, dot]);

  const nextFocus = () =>
    root && target.current && root.hasAttribute("data-seen")
      ? focusAfterCoachmark(root, target.current)
      : dot;

  const change = (next: boolean, reason: string, event: Event) => {
    const details = changeFrom(reason, event);
    onOpenChange?.(next, details);
    if (details.canceled) return;
    setOwnOpen(next);
    if (next || !marksSeen(reason)) return;
    const seenDetails = changeFrom(reason, event);
    onSeenChange?.(true, seenDetails);
    if (!seenDetails.canceled) setOwnSeen(true);
  };

  const press = (event: MouseEvent) => {
    if (open && !loaded) load();
    else change(!open, "trigger-press", event.nativeEvent);
  };

  return (
    <span
      {...rest}
      ref={attachRoot}
      className={classes("culmen-coachmark", className)}
      data-seen={seen ? "" : undefined}
    >
      <span ref={target} className="culmen-coachmark__target">
        {children}
      </span>
      <button
        ref={setDot}
        className="culmen-coachmark__trigger"
        type="button"
        aria-label={label ?? t("coachmark.mark", { title })}
        aria-haspopup="dialog"
        aria-expanded={open}
        onPointerEnter={load}
        onFocus={load}
        onKeyDown={ignoreHeldEnter}
        onClick={press}
      >
        <span className="culmen-coachmark__mark" />
      </button>
      {loaded && root && dot && (
        <loaded.Card
          anchor={root}
          dot={dot}
          open={open}
          title={title}
          description={description}
          actions={actions}
          side={side}
          nextFocus={nextFocus}
          onClose={(reason, event) => change(false, reason, event)}
        />
      )}
    </span>
  );
}
