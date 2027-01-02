const closed = '[hidden="until-found"]';

export const openForInvalid = (panel: Element) => {
  if (panel.matches(closed)) panel.dispatchEvent(new Event("beforematch", { bubbles: true }));
};

export const watchInvalid = (panel: Element) => {
  panel.addEventListener("invalid", () => openForInvalid(panel), true);
};
