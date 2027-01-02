export const goTo = async ({ id }: HTMLElement) => {
  history.replaceState(null, "", " ");
  location.hash = id;
  await new Promise(requestAnimationFrame);
  history.replaceState(null, "", " ");
};

export const requiredIn = (root: HTMLElement, panel: Element) => {
  const form = document.createElement("form");
  form.id = "holds-back";
  root.after(form);
  const field = document.createElement("input");
  field.required = true;
  field.setAttribute("form", form.id);
  field.setAttribute("aria-label", "Postcode");
  panel.append(field);
  form.requestSubmit();
  return field;
};
