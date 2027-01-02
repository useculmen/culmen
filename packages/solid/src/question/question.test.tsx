import "@culmen/css/question.css";
import { describeQuestion, questionFixture } from "@culmen/conformance/question";
import { render } from "@solidjs/web";
import { flush } from "solid-js";
import { afterEach, expect, test, vi } from "vitest";
import { page, userEvent } from "vitest/browser";
import { Question, type QuestionProps } from "./question.tsx";

describeQuestion((props, container) => {
  const dispose = render(
    () => (
      <Question
        options={questionFixture}
        allowOther
        allowNote
        onAnswer={() => {}}
        onSkip={() => {}}
        {...props}
      />
    ),
    container,
  );
  flush();
  return dispose;
});

let dispose = () => {};

afterEach(() => dispose());

const mount = (props: Partial<QuestionProps>) => {
  const onAnswer = vi.fn();
  dispose = render(
    () => (
      <Question
        question="Which database?"
        options={questionFixture}
        onAnswer={onAnswer}
        {...props}
      />
    ),
    document.body,
  );
  flush();
  const form = document.querySelector<HTMLFormElement>(".culmen-question")!;
  return { form, inputs: [...form.querySelectorAll("input")], onAnswer };
};

test("holds the answer back until an option is chosen, then reports it", () => {
  const { form, inputs, onAnswer } = mount({});
  form.requestSubmit();
  expect(onAnswer).not.toHaveBeenCalled();
  inputs[1]!.click();
  form.requestSubmit();
  expect(onAnswer).toHaveBeenCalledExactlyOnceWith({ values: ["sqlite"] });
  expect(form.querySelector(".culmen-question__other, .culmen-question__note")).toBeNull();
});

test("reports every chosen option when several are allowed, and none as an empty answer", () => {
  const { form, inputs, onAnswer } = mount({ multiple: true });
  expect(inputs.map((input) => input.type)).toEqual(["checkbox", "checkbox", "checkbox"]);
  form.requestSubmit();
  inputs[0]!.click();
  inputs[2]!.click();
  form.requestSubmit();
  expect(onAnswer.mock.calls).toEqual([[{ values: [] }], [{ values: ["postgres", "later"] }]]);
});

test("asks for the typed answer once Other is chosen, and reports it with the note", () => {
  const { form, inputs, onAnswer } = mount({ multiple: true, allowOther: true, allowNote: true });
  const typed = form.querySelector<HTMLInputElement>(".culmen-question__other")!;
  inputs[0]!.click();
  form.querySelector<HTMLInputElement>("[data-other] input")!.click();
  flush();
  form.requestSubmit();
  typed.value = "   ";
  form.requestSubmit();
  expect(onAnswer).not.toHaveBeenCalled();
  typed.value = " Turso ";
  form.querySelector("textarea")!.value = "We already pay for it.";
  form.requestSubmit();
  expect(onAnswer).toHaveBeenCalledExactlyOnceWith({
    values: ["postgres"],
    other: "Turso",
    note: "We already pay for it.",
  });
});

test("offers Skip only when it is handled, and skipping does not answer", () => {
  expect(mount({}).form.querySelector(".culmen-question__skip")).toBeNull();
  dispose();
  const onSkip = vi.fn();
  const { form, onAnswer } = mount({ onSkip });
  form.querySelector<HTMLButtonElement>(".culmen-question__skip")!.click();
  expect(onSkip).toHaveBeenCalledOnce();
  expect(onAnswer).not.toHaveBeenCalled();
});

const chosen = (inputs: HTMLInputElement[]) => inputs.filter((input) => input.checked);

const nineAndMore = Array.from({ length: 10 }, (_, index) => ({
  value: `v${index + 1}`,
  label: `Choice ${index + 1}`,
}));

test("picks the answer with the number pressed, as a click does", async () => {
  const onClick = vi.fn();
  const { form, inputs, onAnswer } = mount({ onClick });
  inputs[0]!.focus();
  await userEvent.keyboard("2");
  expect(chosen(inputs)).toEqual([inputs[1]]);
  expect(document.activeElement).toBe(inputs[1]);
  expect(onClick).toHaveBeenCalledOnce();
  await userEvent.keyboard("2");
  expect(chosen(inputs)).toEqual([inputs[1]]);
  form.requestSubmit();
  expect(onAnswer).toHaveBeenCalledExactlyOnceWith({ values: ["sqlite"] });
});

test("toggles the answer with the number pressed when several are allowed", async () => {
  const { inputs } = mount({ multiple: true });
  inputs[0]!.focus();
  await userEvent.keyboard("13");
  expect(chosen(inputs)).toEqual([inputs[0], inputs[2]]);
  await userEvent.keyboard("1");
  expect(chosen(inputs)).toEqual([inputs[2]]);
});

test("leaves the choice alone when the click is refused", async () => {
  const { inputs } = mount({ multiple: true, onClick: (event) => event.preventDefault() });
  inputs[0]!.focus();
  await userEvent.keyboard("2");
  expect(chosen(inputs)).toEqual([]);
});

test("picks Other by its number and then leaves digits to its field", async () => {
  const { form, inputs } = mount({ allowOther: true, allowNote: true });
  inputs[0]!.focus();
  await userEvent.keyboard("4");
  flush();
  const [other, typed] = [
    ...form.querySelectorAll<HTMLInputElement>("[data-other] input, .culmen-question__other"),
  ];
  expect(other!.checked).toBe(true);
  typed!.focus();
  await userEvent.keyboard("12");
  const note = form.querySelector("textarea")!;
  note.focus();
  await userEvent.keyboard("3");
  expect([typed!.value, note.value, other!.checked]).toEqual(["12", "3", true]);
});

test("numbers only the first nine answers", async () => {
  const { form, inputs } = mount({ options: nineAndMore, allowOther: true });
  expect(form.querySelectorAll(".culmen-question__key")).toHaveLength(9);
  expect(form.querySelectorAll("[aria-keyshortcuts]")).toHaveLength(9);
  inputs[0]!.focus();
  await userEvent.keyboard("90");
  expect(chosen(inputs)).toEqual([inputs[8]]);
});

test("ignores keys with a modifier, during composition and when disabled", async () => {
  const { inputs } = mount({ multiple: true });
  inputs[0]!.focus();
  await userEvent.keyboard("{Control>}2{/Control}{Alt>}2{/Alt}{Meta>}2{/Meta}");
  inputs[0]!.dispatchEvent(
    new KeyboardEvent("keydown", { key: "2", bubbles: true, isComposing: true }),
  );
  expect(chosen(inputs)).toEqual([]);
  dispose();
  document.body.replaceChildren();
  const disabled = mount({ multiple: true, disabled: true });
  const key = new KeyboardEvent("keydown", { key: "1", bubbles: true, cancelable: true });
  expect(disabled.inputs[0]!.dispatchEvent(key)).toBe(true);
  expect(chosen(disabled.inputs)).toEqual([]);
});

test("keeps the number out of each answer's name", async () => {
  mount({});
  await expect
    .element(page.getByRole("radio", { name: "SQLite No server to manage", exact: true }))
    .toBeInTheDocument();
});
