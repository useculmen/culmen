import "@culmen/css/shimmer.css";
import { describeShimmer } from "@culmen/conformance/shimmer";
import { mount } from "../story-support/mount.tsx";
import { Shimmer } from "./index.ts";

describeShimmer(({ class: className, ...props }, container) =>
  mount(<Shimmer {...props} className={className} />, container),
);
