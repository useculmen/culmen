import "@culmen/css/field.css";
import { describeField } from "@culmen/conformance/field";
import { render } from "@solidjs/web";
import { flush } from "solid-js";
import { Field } from "./field.tsx";

describeField((props, container) => {
  const dispose = render(
    () => <Field {...props}>{(control) => <input {...control} />}</Field>,
    container,
  );
  flush();
  return dispose;
});
