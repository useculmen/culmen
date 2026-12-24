import "@culmen/css/model-picker.css";
import { describeModelPicker, modelsFixture } from "@culmen/conformance/model-picker";
import { mount } from "../story-support/mount.tsx";
import { ModelPicker } from "./model-picker.tsx";

describeModelPicker(({ class: className, ...props }, container) =>
  mount(
    <ModelPicker<boolean>
      models={modelsFixture}
      defaultValue="swift"
      {...props}
      className={className}
    />,
    container,
  ),
);
