"use client";

import { classes } from "../classes.ts";
import { present } from "../present.ts";
import type {
  EmptyDescriptionProps,
  EmptyPartProps,
  EmptyProps,
  EmptyTitleProps,
} from "./types.ts";

export function Root({ className, ...rest }: EmptyPartProps) {
  return <div {...rest} className={classes("culmen-empty", className)} />;
}

export function Media({ className, ...rest }: EmptyPartProps) {
  return <div {...rest} className={classes("culmen-empty__media", className)} />;
}

export function Title({ level = 3, className, ...rest }: EmptyTitleProps) {
  const Heading = `h${level}` as const;
  return <Heading {...rest} className={classes("culmen-empty__title", className)} />;
}

export function Description({ className, ...rest }: EmptyDescriptionProps) {
  return <p {...rest} className={classes("culmen-empty__description", className)} />;
}

export function Actions({ className, ...rest }: EmptyPartProps) {
  return <div {...rest} className={classes("culmen-empty__actions", className)} />;
}

export function WholeEmpty({
  title,
  headingLevel = 3,
  description,
  media,
  actions,
  ...rest
}: EmptyProps) {
  return (
    <Root {...rest}>
      {present(media) && <Media>{media}</Media>}
      <Title level={headingLevel}>{title}</Title>
      {present(description) && <Description>{description}</Description>}
      {present(actions) && <Actions>{actions}</Actions>}
    </Root>
  );
}
