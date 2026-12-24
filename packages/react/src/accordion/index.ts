import { Header, Item, Panel, Root, Trigger, WholeAccordion } from "./accordion.tsx";

export const Accordion = Object.assign(WholeAccordion, { Root, Item, Header, Trigger, Panel });
export type * from "./types.ts";
