import axe from "axe-core";

const matches = (target: unknown, selector: string) =>
  Boolean(document.querySelector(String(target))?.closest(selector));

const exempt: Record<string, string> = {
  "color-contrast": ".culmen-input-group:has(> :disabled), .culmen-code-field:has(:disabled)",
  "label-content-name-mismatch": '[role="treeitem"]',
};

export const axeViolations = async () => {
  const { violations } = await axe.run(document.body, { rules: { region: { enabled: false } } });
  return violations
    .map(({ id, nodes }) => {
      const selector = exempt[id];
      return {
        id,
        targets: nodes
          .map(({ target }) => target)
          .filter((target) => selector === undefined || !matches(target, selector)),
      };
    })
    .filter(({ targets }) => targets.length > 0)
    .map(({ id, targets }) => `${id}: ${targets.join(", ")}`);
};
