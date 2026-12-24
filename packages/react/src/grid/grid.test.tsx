import "@culmen/css/grid.css";
import { describeGrid } from "@culmen/conformance/grid";
import { mount } from "../story-support/mount.tsx";
import { Grid } from "./index.ts";

describeGrid(({ class: className, ...props }, container) =>
  mount(<Grid {...props} className={className} />, container),
);
