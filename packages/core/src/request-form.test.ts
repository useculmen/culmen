import { expect, test } from "vitest";
import { translateGroup } from "./translate.ts";
import { requestFormMessages } from "./messages/request-form.ts";
import {
  describeFormProblem,
  formProblem,
  formValues,
  isFormAnswer,
  type FormField,
  type FormValue,
} from "./request-form.ts";

const options = [
  { value: "a", label: "A" },
  { value: "b", label: "B" },
];

test.each<[Partial<FormField> & Pick<FormField, "type">, FormValue | undefined, string?]>([
  [{ type: "text" }, undefined],
  [{ type: "text", required: true }, undefined, "missing"],
  [{ type: "text", min: 2 }, "👍", "tooShort"],
  [{ type: "text", max: 1 }, "👍"],
  [{ type: "text" }, 4, "missing"],
  [{ type: "email" }, "ada@example.com"],
  [{ type: "email" }, "ada", "email"],
  [{ type: "url" }, "example.com", "url"],
  [{ type: "date" }, "2028-02-29"],
  [{ type: "date" }, "2027-02-29", "date"],
  [{ type: "date-time" }, "2027-02-28T10:00:00+05:30"],
  [{ type: "date-time" }, "2027-02-28T10:00", "date-time"],
  [{ type: "date-time" }, "2027-02-30T10:00:00Z", "date-time"],
  [{ type: "number", min: 0 }, 0],
  [{ type: "number" }, Number.NaN, "number"],
  [{ type: "number" }, "3", "number"],
  [{ type: "integer" }, 1.5, "integer"],
  [{ type: "integer", max: 5 }, 6, "tooLarge"],
  [{ type: "integer" }, Number.MAX_SAFE_INTEGER],
  [{ type: "integer" }, Number("9007199254740993"), "tooLarge"],
  [{ type: "integer", min: -1e20, max: 1e20 }, Number("-9007199254740993"), "tooSmall"],
  [{ type: "number" }, 1e20],
  [{ type: "text", pattern: "^[A-Z]{2}$" }, "DE"],
  [{ type: "text", pattern: "^[A-Z]{2}$" }, "de", "pattern"],
  [{ type: "text", min: 2, pattern: "^[A-Z]{2}$" }, "D", "tooShort"],
  [{ type: "boolean", required: true }, false],
  [{ type: "choice", options }, "a"],
  [{ type: "choice", options }, "c", "choose"],
  [{ type: "choices", options, min: 1 }, [], "tooFew"],
  [{ type: "choices", options, max: 1 }, ["a", "b"], "tooMany"],
  [{ type: "choices", options }, ["a", "a"], "choose"],
])("%o with %o", (field, value, problem) => {
  expect(formProblem({ name: "x", label: "X", ...field }, value)?.message).toBe(
    problem && `requestForm.problem.${problem}`,
  );
});

test("refuses a value for a field nobody asked for", () => {
  const fields: readonly FormField[] = [{ name: "x", label: "X", type: "text" }];
  expect(isFormAnswer(fields, { x: "1" })).toBe(true);
  expect(isFormAnswer(fields, { x: "1", admin: true })).toBe(false);
  expect(isFormAnswer([{ ...fields[0]!, name: "toString", required: true }], {})).toBe(false);
});

test.each<[Partial<FormField>, Record<string, FormValue>]>([
  [{}, { x: "" }],
  [{ min: 0 }, { x: "" }],
  [{ min: 2 }, {}],
  [{ pattern: "^a" }, {}],
  [{ required: true }, {}],
])("a cleared text with %o answers %o", (limits, answer) => {
  const field: FormField = { name: "x", label: "X", type: "text", value: "abc", ...limits };
  const data = new FormData();
  data.set("field-0", " ");
  expect(formValues([field], data)).toEqual(answer);
});

test("says how large a whole number can be", () => {
  const field: FormField = { name: "x", label: "X", type: "integer" };
  const t = translateGroup(requestFormMessages, "en-US");
  expect(describeFormProblem(formProblem(field, 2 ** 53)!, t)).toBe(
    "Enter 9,007,199,254,740,991 or less",
  );
});

test("a field can say in its own words what is wrong", () => {
  const field: FormField = {
    name: "x",
    label: "X",
    type: "choice",
    options,
    required: true,
    problems: { missing: "Choose a team.", choose: "That team is gone." },
  };
  const t = translateGroup(requestFormMessages);
  expect(describeFormProblem(formProblem(field, undefined)!, t)).toBe("Choose a team.");
  expect(describeFormProblem(formProblem(field, "c")!, t)).toBe("That team is gone.");
  expect(describeFormProblem(formProblem({ ...field, problems: {} }, undefined)!, t)).toBe(
    "Choose an answer",
  );
});
