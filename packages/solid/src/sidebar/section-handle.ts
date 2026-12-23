import { createContext } from "solid-js";
import type { JSX } from "@solidjs/web";

export const SectionHandleContext = createContext<(() => JSX.Element) | null>(null);
