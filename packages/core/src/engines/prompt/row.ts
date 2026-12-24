import { controlsWidth, leavesTooLittle, wrapsLine } from "./row-fit.ts";

export interface PromptRowOptions {
  box: HTMLElement;
  field: HTMLElement;
  controls: HTMLElement;
  isBlank: () => boolean;
  isWrapped: () => boolean;
  onCramped: (isCramped: boolean) => void;
  onWrapped: () => void;
}

export const watchPromptRow = ({
  box,
  field,
  controls,
  isBlank,
  isWrapped,
  onCramped,
  onWrapped,
}: PromptRowOptions) => {
  let next = 0;
  const measure = () => {
    onCramped(leavesTooLittle(box, controls));
    if (!isBlank() && wrapsLine(field)) onWrapped();
  };
  measure();
  const widths = () => `${box.offsetWidth} ${controlsWidth(controls)}`;
  let measured = widths();
  const resize = new ResizeObserver(() => {
    const now = widths();
    if (now === measured && isWrapped()) return;
    measured = now;
    cancelAnimationFrame(next);
    next = requestAnimationFrame(measure);
  });
  const watch = () => {
    for (const element of [box, field, ...controls.children]) resize.observe(element);
  };
  const added = new MutationObserver(watch);
  watch();
  added.observe(controls, { childList: true });
  return () => {
    cancelAnimationFrame(next);
    added.disconnect();
    resize.disconnect();
  };
};
