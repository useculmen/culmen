import "@culmen/css/question.css";
import { describeQuestion, questionFixture } from "@culmen/conformance/question";
import { render } from "@solidjs/web";
import { flush } from "solid-js";
import { afterEach, expect, test, vi } from "vitest";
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
      <Question prompt="Which database?" options={questionFixture} onAnswer={onAnswer} {...props} />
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
