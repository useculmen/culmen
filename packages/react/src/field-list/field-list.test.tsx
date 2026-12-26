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
import { useEffect, useState } from "react";
import { expect, test, vi } from "vitest";
import { userEvent } from "vitest/browser";
import { Checkbox } from "../checkbox/checkbox.tsx";
import { NativeSelect } from "../native-select/native-select.tsx";
import { mount, mountWith } from "../story-support/mount.tsx";
import { TextArea } from "../text-area/text-area.tsx";
import { TextField } from "../text-field/text-field.tsx";
import { FieldList } from "./field-list.tsx";

const fields = {
  city: <TextField label="City" name="city" />,
  none: "No fields",
  pickup: <Checkbox>Pick up</Checkbox>,
  stay: <NativeSelect label="Stay" items={["No stop", "One hour"]} />,
  notes: <TextArea label="Notes" />,
};

function Stops({ first, field = "city", class: className, ...props }: FieldListContract) {
  const [rows, setRows] = useState(first ?? firstRows);
  const [app] = useState(() => fieldListApp(props, setRows));
  const { apply: _, ...rest } = props;
  return (
    <FieldList {...fieldListFixture} {...rest} {...app} className={className} rows={rows}>
      {() => fields[field]}
    </FieldList>
  );
}

const nothing = () => {};

describeFieldList((props, container) => mount(<Stops {...props} />, container));

test("a new list of the same ids keeps every row and what a person typed", async () => {
  const left = vi.fn();
  const City = () => {
    useEffect(() => left, []);
    return <TextField label="City" name="city" />;
  };
  const container = document.body.appendChild(document.createElement("div"));
  const { dispose, set } = mountWith(
    ["a", "b"],
    (rows) => (
      <FieldList
        {...fieldListFixture}
        rows={rows}
        onAdd={nothing}
        onRemove={nothing}
        onMove={nothing}
      >
        {() => <City />}
      </FieldList>
    ),
    container,
  );
  const input = container.querySelector<HTMLInputElement>('[name="city"]')!;
  await userEvent.fill(input, "Pune");
  set(["a", "b"]);
  set(["b", "a"]);
  expect(container.querySelectorAll('[name="city"]')[1]).toBe(input);
  expect(input.value).toBe("Pune");
  expect(left).not.toHaveBeenCalled();
  dispose();
  container.remove();
});
