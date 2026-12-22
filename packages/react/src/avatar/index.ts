import { Fallback, Image, Root, WholeAvatar } from "./avatar.tsx";

export const Avatar = Object.assign(WholeAvatar, { Root, Image, Fallback });
export type * from "./types.ts";
