const focusEvents = ["blur", "focus", "focusout", "focusin"];

const stop = (event: Event) => event.stopImmediatePropagation();

const focusAgainInSilence = (select: HTMLSelectElement) => {
  for (const type of focusEvents) window.addEventListener(type, stop, true);
  select.blur();
  select.focus({ preventScroll: true });
  for (const type of focusEvents) window.removeEventListener(type, stop, true);
};

export const forgetRefusedPicks = () => {
  if (!navigator.vendor.startsWith("Apple")) return;
  window.addEventListener(
    "change",
    (event) => {
      const select = event.composedPath()[0];
      if (!(select instanceof HTMLSelectElement) || !select.matches("[class*='culmen-']")) return;
      const picked = select.value;
      setTimeout(() => {
        if (select.value !== picked && select.matches(":focus")) focusAgainInSilence(select);
      });
    },
    true,
  );
};
