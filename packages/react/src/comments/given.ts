import type { CommentThread } from "@culmen/core";
import { createContext } from "react";
import type { CommentsProps } from "./types.ts";

export const GivenMention = createContext<CommentsProps["mention"]>(undefined);

export const GivenChildren = createContext<{
  threads: readonly CommentThread[];
  draw: NonNullable<CommentsProps["children"]>;
} | null>(null);
