import type {
  Accordion,
  AccordionHeader,
  AccordionItem,
  AccordionPanel,
  AccordionTrigger,
} from "@ui-sdk/react/accordion";
import type { ComponentProps, ReactNode } from "react";
import type { Classed } from "../classes.ts";

export type AccordionRootProps = Classed<ComponentProps<typeof Accordion>>;
export type AccordionItemProps = Classed<ComponentProps<typeof AccordionItem>>;
export type AccordionHeaderProps = Classed<ComponentProps<typeof AccordionHeader>>;
export type AccordionTriggerProps = Classed<ComponentProps<typeof AccordionTrigger>>;
export type AccordionPanelProps = Classed<ComponentProps<typeof AccordionPanel>>;

export interface AccordionSection {
  value: string;
  label: ReactNode;
  content: ReactNode;
  disabled?: boolean;
}

export interface AccordionProps extends Omit<AccordionRootProps, "children"> {
  items: readonly AccordionSection[];
}
