import { Description, Root, Title, WholeAlert } from "./alert.tsx";

export const Alert = Object.assign(WholeAlert, { Root, Title, Description });
export type * from "./types.ts";
