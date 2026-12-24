---
name: new-component
description: Add a new component to Culmen across every package, from scaffold to passing checks. Use when asked to create, add or scaffold a component.
argument-hint: <name> <category>
metadata:
  internal: true
---

# Add a component

A component is one spec and the files that follow from it. Write the spec first, and let every other file follow it. `AGENTS.md` holds the rules. This is the order of work.

1. **Scaffold.** Run `pnpm scaffold <name> <category>`. The name is kebab-case, such as `date-range-picker`. The category is a key of `categories` in `packages/core/src/index.ts`; pick the one whose `test` describes the component. The story title follows the category, such as `Components/Forms/TextField` or `AI/Message`. It writes twelve files and overwrites nothing:
   - `packages/core/src/specs/<name>.ts`
   - `packages/css/src/<name>.css` and `<name>.test.ts`
   - `packages/conformance/src/<name>.ts`
   - `packages/solid/src/<name>/` with the component, `index.ts`, a test, a story and an example
   - three changesets in `.changeset/`
2. **Find the nearest sibling.** Open the spec, stylesheet, conformance suite and Solid folder of the existing component most like this one. Reuse its part names, prop names and structure. Do not invent a second way to do something a sibling already does.
3. **Spec.** Fill in `summary`, `useWhen`, `doNotUseWhen` and `a11y.wcag`. Keep `summary` to a sentence or two and put finer points in `behavior`. Then fill in the real `parts`, `props`, `markup`, `dataAttributes`, `cssVars` and `keyboard`. Every element class in the markup needs a part. `packages/css/specs.test.ts` fails until the spec is complete.
4. **Stylesheet.** Style the markup from the spec. `packages/css/rules.test.ts` checks the rules: the components layer, `culmen-` classes, token colors, logical properties, and no undefined `--culmen-*` property. Import the stylesheet of each component this one renders.
5. **Conformance suite.** Cover every prop value, state and key the spec names. The suite runs against the spec markup in `@culmen/css` and against the rendered component in `@culmen/solid`.
6. **Solid component.** Read the `solid-2.0` skill before writing. Render exactly the markup in the spec. Call `flush()` before asserting on the DOM in tests.
7. **Story.** Show each variant worth seeing. Set `parameters: { spec }` so the controls come from the spec.
8. **Example.** Write the shortest `example.tsx` that a real app would start from, with every required prop and the callback the app needs. The component's docs page shows it.
9. **Changesets.** Rewrite the three scaffolded changesets to say what the component is.
10. **Check.** Run `pnpm check` and fix until it passes. Never weaken or remove a test to get there.
11. **Screenshots.** Run `pnpm screenshots`, which needs Docker, and look at the new images. Without Docker, skip this step and name the new stories in the pull request. Commit only the references for the new stories. A changed image of an existing story is a regression to fix, not a reference to update.
12. **Commit** each step that stands alone, in the format `AGENTS.md` gives, and include the changesets.
