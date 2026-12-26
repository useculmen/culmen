export const forcedColorsIn = (value: string) =>
  ["CanvasText", "Highlight"].filter((name) => {
    const probe = document.createElement("span");
    probe.style.color = name;
    document.body.append(probe);
    const { color } = getComputedStyle(probe);
    probe.remove();
    return value.includes(color);
  });
