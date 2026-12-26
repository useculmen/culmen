import "@culmen/css/field.css";
import "@culmen/css/text-field.css";
import { describeTextField, type GroupedTextProps } from "@culmen/conformance/text-field";
import { render } from "@solidjs/web";
import { createSignal, flush } from "solid-js";
import { TextField } from "./text-field.tsx";

describeTextField(
  (props, container) => {
    const dispose = render(() => <TextField {...props} />, container);
    flush();
    return dispose;
  },
  {
    renderChanging: (first, container) => {
      const [props, setProps] = createSignal<Partial<GroupedTextProps>>(first);
      const dispose = render(() => <TextField label="IBAN" {...props()} />, container);
      flush();
      return {
        dispose,
        set: (next) => {
          setProps(next);
          flush();
        },
      };
    },
  },
);
