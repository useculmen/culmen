import type { ComponentPropsWithRef, ReactNode } from "react";

export type EmptyPartProps = ComponentPropsWithRef<"div">;

export interface EmptyTitleProps extends ComponentPropsWithRef<"h3"> {
  level?: 1 | 2 | 3 | 4 | 5 | 6;
}

export type EmptyDescriptionProps = ComponentPropsWithRef<"p">;

export interface EmptyProps extends Omit<EmptyPartProps, "title" | "children"> {
  title: ReactNode;
  headingLevel?: NonNullable<EmptyTitleProps["level"]> | undefined;
  description?: ReactNode;
  media?: ReactNode;
  actions?: ReactNode;
}
