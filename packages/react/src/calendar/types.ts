import type { SpecProps } from "@culmen/core";
import type spec from "@culmen/core/specs/calendar";
import type { Calendar as CalendarRoot } from "@ui-sdk/react/calendar";
import type { Classed } from "../classes.ts";
import type { ComponentProps } from "react";

export type CalendarMode = NonNullable<SpecProps<typeof spec>["mode"]>;

export type CalendarProps = Classed<
  Omit<ComponentProps<typeof CalendarRoot>, "render" | "children">
> & { monthMenus?: boolean };
