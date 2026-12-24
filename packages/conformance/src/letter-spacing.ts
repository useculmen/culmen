const steps = [600, 700, 800];

export const spacing = (element: Element) => {
  const { fontSize, letterSpacing } = getComputedStyle(element);
  return Number(((parseFloat(letterSpacing) || 0) / parseFloat(fontSize)).toFixed(4));
};

export const spacingOfItsSize = (element: Element) => {
  const { fontSize } = getComputedStyle(element);
  const root = getComputedStyle(document.documentElement);
  const step = steps.find(
    (size) =>
      parseFloat(root.getPropertyValue(`--culmen-font-size-${size}`)) *
        parseFloat(root.fontSize) ===
      parseFloat(fontSize),
  );
  return step ? parseFloat(root.getPropertyValue(`--culmen-font-letter-spacing-${step}`)) : 0;
};
