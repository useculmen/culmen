import { Actions, Close, Description, Root, Title, WholeAlert } from "./alert.tsx";

export const Alert = Object.assign(WholeAlert, { Root, Title, Description, Actions, Close });
export type * from "./types.ts";
