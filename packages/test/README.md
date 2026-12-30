# @culmen/test

Tests an app built with [Culmen](https://github.com/useculmen/culmen) in the words on its screen. A test names things as a person reads them, presses real keys and needs no selector, so it still passes when the markup changes. It works with Solid and with React.

It runs in [Vitest browser mode](https://vitest.dev/guide/browser/), so set that up first, with the Playwright provider.

```sh
npm install --save-dev @culmen/test
```

```tsx
import { openApp, screenProblems } from "@culmen/test";
import { render } from "@solidjs/web";
import { expect, test } from "vitest";
import { App } from "./app.tsx";

test("a person changes an order and allows the email", async () => {
  const person = await openApp((root) => render(() => <App />, root), { at: "?page=orders" });
  await person.in("Orders").editCell({ row: "SO-12", column: "Packer", value: "Ada Okafor" });
  await person.press("Assistant");
  await person.ask("Email the customers of late orders");
  await person.answer("Allow");
  await person.sees(/^I wrote to the customers/);
  expect(await screenProblems()).toEqual([]);
});
```

In React, mount with `createRoot`:

```tsx
const person = await openApp((root) => {
  const app = createRoot(root);
  app.render(<App />);
  return () => app.unmount();
});
```

`openApp` empties the local and session storage, opens the address in `at`, sets the size of a desktop and removes the app when the test ends. When a test shows the app in another way, `createPerson()` gives the person alone.

## What a person does

| Step                                    | What it does                                                                                                                                                                                        |
| --------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `in(place)`                             | Looks only inside a dialog, a region, a table, a row or an item. Without a name of its own, a row or an item is found by its text                                                                   |
| `press(name)`                           | Presses a button, a link, a tab, an option or a menu item                                                                                                                                           |
| `cannotPress(name)`                     | Checks that a control is there and turned off                                                                                                                                                       |
| `enter({ label: value })`               | Sets fields by their label: text, a number, `true` or `false` for a checkbox or a switch, the label of a choice, a list of labels where several can be chosen, `2027-03-09` for a date, or a `File` |
| `editCell({ row, column, value })`      | Edits a cell of DataGrid as a person would type it, also when the row is out of view                                                                                                                |
| `ask(prompt)`                           | Writes a prompt and sends it with Enter                                                                                                                                                             |
| `answer(choice)` or `answer({ label })` | Answers an ApprovalRequest, a Question or a RequestForm. A risky action gets its second press                                                                                                       |
| `close()`                               | Closes the dialog or menu on top with Escape                                                                                                                                                        |
| `sees(...texts)`, `doesNotSee(...)`     | Waits until a text shows, or is gone. Text that only a screen reader reads does not count                                                                                                           |
| `reads({ name: value })`                | Waits until a field, a term of a list or, in a row, a column has this value. A control that is on or off reads as `on` or `off`                                                                     |
| `hears(text)`                           | Waits until a screen reader is told this, and fails when it is said twice                                                                                                                           |
| `hasNotHeard(text)`                     | Checks that a screen reader was not told this up to now. It does not wait                                                                                                                           |
| `isOn(name)`                            | Waits until the focus is on this control or heading                                                                                                                                                 |

A name is the whole name, or a part of it when nothing has the whole one. A `RegExp` works too. `reads` and `hears` take the whole text. Every step waits up to 5 seconds, which `patience` changes, and `enter` fails when the field does not take the value.

## Keys or a pointer

The person uses the keyboard, so a step fails when Tab and the arrow keys do not reach a control. Each press also checks that nothing covers the control, so a pointer could press it too. Pass `with: "pointer"` to click instead.

## When a step fails

The message says what a person would say, and what is there instead:

```
press("Save"): The keyboard does not reach button "Save". It is not a Tab stop, and the arrow keys end at button "Send".
press("Undo"): 2 things are named "Undo". Say where with in():
- button "Undo" in log "Timeline"
- button "Undo" in group "Emails of this request"
```

## Check a screen

`screenProblems()` looks at the page 1280 and 320 CSS pixels wide, in light and dark mode. It returns every fault that [axe](https://github.com/dequelabs/axe-core) finds, and says when the page scrolls sideways. Name parts that scroll on their own in `scrollers`, such as `screenProblems({ scrollers: ".list" })`.
