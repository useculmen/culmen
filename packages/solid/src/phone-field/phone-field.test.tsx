import "@culmen/css/phone-field.css";
import { describePhoneField, phoneNumbers } from "@culmen/conformance/phone-field";
import { render } from "@solidjs/web";
import { createSignal, flush } from "solid-js";
import { PhoneField, type PhoneFieldProps } from "./phone-field.tsx";

describePhoneField(
  (props, container) => {
    const dispose = render(() => <PhoneField numbers={phoneNumbers} {...props} />, container);
    flush();
    return dispose;
  },
  {
    renderChanging: (first, container) => {
      const [props, setProps] = createSignal<Partial<PhoneFieldProps>>(first);
      const dispose = render(
        () => <PhoneField label="Phone" numbers={phoneNumbers} {...props()} />,
        container,
      );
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
