import "@culmen/css/skeleton.css";
import { describeSkeleton } from "@culmen/conformance/skeleton";
import { mount } from "../story-support/mount.tsx";
import { Skeleton } from "./index.ts";

describeSkeleton(({ class: className, ...props }, container) =>
  mount(<Skeleton {...props} className={className} />, container),
);
