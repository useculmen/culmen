const leastField = 10;
const wrapsAfter = 1.5;

const px = (value: string) => parseFloat(value) || 0;

const widthsOf = (controls: HTMLElement) =>
  [...controls.children]
    .map((child) => (child instanceof HTMLElement ? child.offsetWidth : 0))
    .filter((width) => width > 0);

export const controlsWidth = (controls: HTMLElement) =>
  widthsOf(controls).reduce((total, width) => total + width, 0);

export const wrapsLine = (field: HTMLElement) => {
  const style = getComputedStyle(field);
  const text = field.clientHeight - 2 * px(style.paddingTop);
  return text > px(style.lineHeight) * wrapsAfter;
};

export const leavesTooLittle = (box: HTMLElement, controls: HTMLElement) => {
  const style = getComputedStyle(box);
  const rem = px(getComputedStyle(document.documentElement).fontSize);
  const gaps = widthsOf(controls).length * px(style.columnGap);
  const room = box.clientWidth - px(style.paddingLeft) - px(style.paddingRight);
  return room - gaps - controlsWidth(controls) < leastField * rem;
};
