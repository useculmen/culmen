import { createContext } from "solid-js";

export const GroupSpeaks = createContext<() => boolean>(() => false);
