"use client";

import { classes } from "../classes.ts";
import { present } from "../present.ts";
import type { ItemDescriptionProps, ItemPartProps, ItemProps, ItemRootProps } from "./types.ts";

export function Root({ variant = "plain", className, ...rest }: ItemRootProps) {
  return <div {...rest} className={classes("culmen-item", className)} data-variant={variant} />;
}

export function Media({ className, ...rest }: ItemPartProps) {
  return <div {...rest} className={classes("culmen-item__media", className)} />;
}

export function Content({ className, ...rest }: ItemPartProps) {
  return <div {...rest} className={classes("culmen-item__content", className)} />;
}

export function Title({ className, ...rest }: ItemPartProps) {
  return <div {...rest} className={classes("culmen-item__title", className)} />;
}

export function Description({ className, ...rest }: ItemDescriptionProps) {
  return <p {...rest} className={classes("culmen-item__description", className)} />;
}

export function Actions({ className, ...rest }: ItemPartProps) {
  return <div {...rest} className={classes("culmen-item__actions", className)} />;
}

export function WholeItem({ title, description, media, actions, ...rest }: ItemProps) {
  return (
    <Root {...rest}>
      {present(media) && <Media>{media}</Media>}
      <Content>
        <Title>{title}</Title>
        {present(description) && <Description>{description}</Description>}
      </Content>
      {present(actions) && <Actions>{actions}</Actions>}
    </Root>
  );
}
