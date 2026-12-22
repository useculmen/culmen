import "@culmen/css/model-picker.css";
import { describeModelPicker, modelsFixture } from "@culmen/conformance/model-picker";
import { render } from "@solidjs/web";
import { flush } from "solid-js";
import { ModelPicker, type ModelPickerProps } from "./model-picker.tsx";

describeModelPicker((props, container) => {
  const given = props as unknown as Partial<ModelPickerProps<boolean>>;
  const dispose = render(
    () => <ModelPicker<boolean> models={modelsFixture} defaultValue="swift" {...given} />,
    container,
  );
  flush();
  return dispose;
});
