import "@culmen/css/checkbox.css";
import "@culmen/css/field-list.css";
import "@culmen/css/native-select.css";
import "@culmen/css/text-area.css";
import "@culmen/css/text-field.css";
import {
  describeFieldList,
  fieldListApp,
  fieldListFixture,
  firstRows,
  type FieldListContract,
} from "@culmen/conformance/field-list";
import { render } from "@solidjs/web";
import { createSignal, flush, onCleanup, omit, untrack } from "solid-js";
import { expect, onTestFinished, test, vi } from "vitest";
import { userEvent } from "vitest/browser";
import { Checkbox } from "../checkbox/checkbox.tsx";
import { NativeSelect } from "../native-select/native-select.tsx";
import { TextArea } from "../text-area/text-area.tsx";
import { TextField } from "../text-field/text-field.tsx";
import { FieldList } from "./field-list.tsx";

const fields = {
  city: () => <TextField label="City" name="city" />,
  none: () => "No fields",
  pickup: () => <Checkbox>Pick up</Checkbox>,
  stay: () => <NativeSelect label="Stay" items={["No stop", "One hour"]} />,
  notes: () => <TextArea label="Notes" />,
};

function Stops(props: FieldListContract) {
  const [rows, setRows] = createSignal<readonly string[]>(untrack(() => props.first ?? firstRows));
  const rest = omit(props, "first", "field", "apply", "onAdd", "onRemove", "onMove");
  return (
    <FieldList {...fieldListFixture} {...rest} {...fieldListApp(props, setRows)} rows={rows()}>
      {() => fields[props.field ?? "city"]()}
    </FieldList>
  );
}

describeFieldList((props, container) => {
  const dispose = render(() => <Stops {...props} />, container);
  flush();
  return dispose;
});

test("a new list of the same ids keeps every row and what a person typed", async () => {
  const left = vi.fn();
  const [rows, setRows] = createSignal(["a", "b"]);
  const City = () => {
    onCleanup(left);
    return <TextField label="City" name="city" />;
  };
  onTestFinished(
    render(
      () => (
        <FieldList
          {...fieldListFixture}
          rows={rows()}
          onAdd={() => {}}
          onRemove={() => {}}
          onMove={() => {}}
        >
          {() => <City />}
        </FieldList>
      ),
      document.body,
    ),
  );
  flush();
  const input = document.querySelector<HTMLInputElement>('[name="city"]')!;
  await userEvent.fill(input, "Pune");
  setRows(["a", "b"]);
  flush();
  setRows(["b", "a"]);
  flush();
  expect(document.querySelectorAll('[name="city"]')[1]).toBe(input);
  expect(input.value).toBe("Pune");
  expect(left).not.toHaveBeenCalled();
});
