import type { ComponentPropsWithRef, ReactNode } from "react";

export type CardPartProps = ComponentPropsWithRef<"div">;

export interface CardTitleProps extends ComponentPropsWithRef<"h3"> {
  level?: 1 | 2 | 3 | 4 | 5 | 6;
}

export type CardDescriptionProps = ComponentPropsWithRef<"p">;

export interface CardProps extends Omit<CardPartProps, "title"> {
  title?: ReactNode;
  headingLevel?: 1 | 2 | 3 | 4 | 5 | 6;
  description?: ReactNode;
  footer?: ReactNode;
}
