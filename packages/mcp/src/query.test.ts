import { describe, expect, test } from "vitest";
import { loadCatalog } from "./catalog.ts";
import { checkPlan, search } from "./query.ts";

const catalog = await loadCatalog();

describe("search", () => {
  test("ranks an exact name first", () => {
    expect(search(catalog, "dialog")[0]?.name).toBe("Dialog");
    expect(search(catalog, "alert dialog")[0]?.name).toBe("AlertDialog");
  });

  test("finds a component by what it is for", () => {
    expect(search(catalog, "date input")[0]?.name).toBe("DatePicker");
  });
});

describe("checkPlan", () => {
  test("accepts a plan that matches the specs", () => {
    expect(
      checkPlan(catalog, {
        component: "Dialog",
        props: { size: "sm" },
        children: [
          { component: "Button", props: { variant: "outline", loading: true, onClick: "save" } },
        ],
      }),
    ).toEqual([]);
  });

  test("flags values outside the spec and suggests a component for a typo", () => {
    const findings = checkPlan(catalog, {
      component: "Dialog",
      props: { size: "xl" },
      children: [
        { component: "Buton", props: { loading: "yes" } },
        { component: "Button", props: { loading: "yes" } },
      ],
    });
    expect(findings.map((finding) => [finding.path, finding.severity])).toEqual([
      ["Dialog", "error"],
      ["Dialog > Buton[0]", "error"],
      ["Dialog > Button[1]", "error"],
    ]);
    expect(findings[1]?.message).toContain("Closest: Button");
  });

  test("notes a prop the spec does not list", () => {
    expect(checkPlan(catalog, { component: "Button", props: { tone: "info" } })).toEqual([
      expect.objectContaining({ severity: "note" }),
    ]);
  });
});
