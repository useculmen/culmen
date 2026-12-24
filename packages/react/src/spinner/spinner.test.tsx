import "@culmen/css/spinner.css";
import { describeSpinner } from "@culmen/conformance/spinner";
import { mount } from "../story-support/mount.tsx";
import { Spinner } from "./index.ts";

describeSpinner(({ class: className, ...props }, container) =>
  mount(<Spinner {...props} className={className} />, container),
);
