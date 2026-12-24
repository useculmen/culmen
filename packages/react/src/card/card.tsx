"use client";

import { classes } from "../classes.ts";
import { present } from "../present.ts";
import type { CardDescriptionProps, CardPartProps, CardProps, CardTitleProps } from "./types.ts";

export function Root({ className, ...rest }: CardPartProps) {
  return <div {...rest} className={classes("culmen-card", className)} />;
}

export function Header({ className, ...rest }: CardPartProps) {
  return <div {...rest} className={classes("culmen-card__header", className)} />;
}

export function Title({ level = 3, className, ...rest }: CardTitleProps) {
  const Heading = `h${level}` as const;
  return <Heading {...rest} className={classes("culmen-card__title", className)} />;
}

export function Description({ className, ...rest }: CardDescriptionProps) {
  return <p {...rest} className={classes("culmen-card__description", className)} />;
}

export function Content({ className, ...rest }: CardPartProps) {
  return <div {...rest} className={classes("culmen-card__content", className)} />;
}

export function Footer({ className, ...rest }: CardPartProps) {
  return <div {...rest} className={classes("culmen-card__footer", className)} />;
}

export function WholeCard({
  title,
  headingLevel = 3,
  description,
  footer,
  children,
  ...rest
}: CardProps) {
  const hasTitle = present(title);
  const hasDescription = present(description);
  return (
    <Root {...rest}>
      {(hasTitle || hasDescription) && (
        <Header>
          {hasTitle && <Title level={headingLevel}>{title}</Title>}
          {hasDescription && <Description>{description}</Description>}
        </Header>
      )}
      {present(children) && <Content>{children}</Content>}
      {present(footer) && <Footer>{footer}</Footer>}
    </Root>
  );
}
