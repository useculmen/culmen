const clearance = 32;

const breakpointOf = (element: HTMLElement, property: string) => {
  const style = getComputedStyle(element);
  const length = style.getPropertyValue(property).trim();
  const unit = length.endsWith("rem")
    ? getComputedStyle(document.documentElement).fontSize
    : length.endsWith("em")
      ? style.fontSize
      : "1";
  return Number.parseFloat(length) * Number.parseFloat(unit);
};

export function watchNarrow(
  element: HTMLElement,
  property: string,
  onChange: (isNarrow: boolean) => void,
): () => void {
  let last: boolean | undefined;
  let frame = 0;
  let unfoldedAt: number | undefined;
  let refused = Number.NEGATIVE_INFINITY;
  const update = () => {
    const width = element.offsetWidth;
    if (width === 0) return false;
    const isShort = width < breakpointOf(element, property);
    if (isShort && unfoldedAt !== undefined) refused = unfoldedAt;
    unfoldedAt = undefined;
    const isNarrow = isShort || (last === true && width <= refused + clearance);
    if (isNarrow === last) return false;
    if (last) {
      unfoldedAt = width;
      refused = Number.NEGATIVE_INFINITY;
    }
    last = isNarrow;
    onChange(isNarrow);
    return true;
  };
  const sizes = new ResizeObserver(() => {
    if (!update()) return;
    sizes.disconnect();
    frame = requestAnimationFrame(() => sizes.observe(element));
  });
  update();
  sizes.observe(element);
  return () => {
    cancelAnimationFrame(frame);
    sizes.disconnect();
  };
}
