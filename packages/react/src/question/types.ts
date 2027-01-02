import type { QuestionAnswer, QuestionOption, SpecProps } from "@culmen/core";
import type spec from "@culmen/core/specs/question";
import type { ComponentPropsWithRef } from "react";

type QuestionSpecProps = SpecProps<typeof spec>;

export interface QuestionProps
  extends
    QuestionSpecProps,
    Omit<
      ComponentPropsWithRef<"form">,
      keyof QuestionSpecProps | "children" | "onSubmit" | "name"
    > {
  question: string;
  options: readonly QuestionOption[];
  multiple?: boolean | undefined;
  allowOther?: boolean | undefined;
  allowNote?: boolean | undefined;
  name?: string | undefined;
  submitLabel?: string | undefined;
  skipLabel?: string | undefined;
  otherLabel?: string | undefined;
  otherAnswerLabel?: string | undefined;
  noteLabel?: string | undefined;
  onAnswer?: ((answer: QuestionAnswer) => void) | undefined;
  onSkip?: (() => void) | undefined;
}
