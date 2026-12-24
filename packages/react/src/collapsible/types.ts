import type { Collapsible, CollapsiblePanel, CollapsibleTrigger } from "@ui-sdk/react/collapsible";
import type { ComponentProps } from "react";
import type { Classed } from "../classes.ts";

export type CollapsibleRootProps = Classed<ComponentProps<typeof Collapsible>>;
export type CollapsibleTriggerProps = Classed<ComponentProps<typeof CollapsibleTrigger>>;
export type CollapsiblePanelProps = Classed<ComponentProps<typeof CollapsiblePanel>>;
