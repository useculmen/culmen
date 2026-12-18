import "@culmen/css/field.css";
import "@culmen/css/native-select.css";
import { describeNativeSelect, nativeSelectItems } from "@culmen/conformance/native-select";
import { render } from "@solidjs/web";
import { flush } from "solid-js";
import { NativeSelect } from "./native-select.tsx";

describeNativeSelect((props, container) => {
  const dispose = render(() => <NativeSelect {...props} items={nativeSelectItems} />, container);
  flush();
  return dispose;
});
