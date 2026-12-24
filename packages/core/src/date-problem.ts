export function watchDateProblem(root: HTMLElement, onChange: (hasProblem: boolean) => void) {
  const report = () => onChange(root.hasAttribute("data-invalid"));
  const observer = new MutationObserver(report);
  observer.observe(root, { attributes: true, attributeFilter: ["data-invalid"] });
  report();
  return () => observer.disconnect();
}
