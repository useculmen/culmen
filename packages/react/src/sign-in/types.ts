import type { ChangeDetails } from "@culmen/core";
import type { SignInAnswer, SignInHandlers, SignInStep } from "@culmen/core/engines/sign-in";
import type { IconSource } from "@culmen/icons";
import type { ComponentPropsWithRef, ReactNode } from "react";
import type { HeadingLevel } from "../heading/types.ts";

export interface SignInProvider {
  id: string;
  label: string;
  href?: string;
  icon?: IconSource;
}

export interface SignInProps
  extends SignInHandlers, Omit<ComponentPropsWithRef<"section">, "title" | "children"> {
  title?: ReactNode;
  description?: ReactNode;
  headingLevel?: HeadingLevel;
  providers?: readonly SignInProvider[];
  remember?: boolean;
  forgotHref?: string | undefined;
  footer?: ReactNode;
  action?: string | undefined;
  disabled?: boolean;
  step?: SignInStep;
  defaultStep?: SignInStep;
  onStepChange?: (step: SignInStep, details: ChangeDetails<"answer" | "back-press">) => void;
  email?: string;
  defaultEmail?: string;
  onEmailChange?: (email: string, details: ChangeDetails) => void;
  defaultAnswer?: SignInAnswer | undefined;
}
