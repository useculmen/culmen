import spec from "@culmen/core/specs/switch";
import { describeCheckbox, type Render } from "./checkbox.ts";

export function describeSwitch(render: Render, { scripted = true } = {}) {
  describeCheckbox(render, { scripted, spec });
}
