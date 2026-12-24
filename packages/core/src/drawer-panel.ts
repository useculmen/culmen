import type { SnapPoint } from "@ui-sdk/core/drawer";

const lengthOf = (point: SnapPoint) => {
  if (typeof point === "number") return point <= 1 ? `${point * 100}dvh` : `${point}px`;
  return point.replace(/%$/, "dvh");
};

export function drawerHeights(
  side: string,
  snapPoints: readonly SnapPoint[] | undefined,
  snapPoint: SnapPoint | null | undefined,
) {
  if (side !== "bottom" || !snapPoints?.length || snapPoints.includes("content")) return undefined;
  const tallest = `min(100dvh, max(${snapPoints.map(lengthOf).join(", ")}))`;
  return {
    height: tallest,
    hidden: `max(0px, ${tallest} - ${lengthOf(snapPoint ?? snapPoints[0]!)})`,
  };
}

const focusable =
  'a[href], button, input:not([type="hidden"]), select, textarea, summary, [tabindex], [contenteditable]:not([contenteditable="false"])';

export function drawerFocus(panel: HTMLElement, isTouch: boolean): HTMLElement {
  const controls = [...panel.querySelectorAll<HTMLElement>(focusable)].filter(
    (control) =>
      control.tabIndex >= 0 &&
      !control.matches(":disabled") &&
      control.checkVisibility({ visibilityProperty: true }),
  );
  const chosen = controls.find((control) => control.hasAttribute("autofocus"));
  if (chosen) return chosen;
  if (isTouch) return panel;
  const hasHeader = panel.querySelector(".culmen-drawer__header") !== null;
  return (
    controls.find(
      (control) =>
        !hasHeader ||
        !control.closest(".culmen-drawer__header, .culmen-drawer__footer, .culmen-drawer__handle"),
    ) ?? panel
  );
}

export function pressesDrawerGap(panel: HTMLElement | null | undefined, event: Event | undefined) {
  if (!panel || !(event instanceof MouseEvent)) return false;
  const { left, right } = panel.getBoundingClientRect();
  if (panel.dataset.side === "right") return event.clientX >= left;
  return panel.dataset.side === "left" && event.clientX <= right;
}
