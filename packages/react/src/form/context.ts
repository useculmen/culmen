import { keepEqual } from "@culmen/core";
import {
  createFormSession,
  type FieldState,
  type FormSession,
  type FormSessionOptions,
  type FormState,
  type FormTranslate,
  type ListField,
} from "@culmen/core/engines/form";
import { nobody, peopleAt } from "@culmen/core/engines/together";
import { createContext, useContext, useState, useSyncExternalStore, type ReactNode } from "react";
import type { HeadingLevel } from "../heading/types.ts";

export type DrawControl = (control: never) => ReactNode;

export type DrawControls = Readonly<Record<string, DrawControl | undefined>>;

export interface FormView {
  id: string;
  session: FormSession;
  t: FormTranslate;
  locale: string | undefined;
  rowLabel: (field: ListField, index: number) => string;
  resets: number;
  isDisabled: boolean;
  savesOnChange: boolean;
  stepLevel: HeadingLevel;
  submitLabel: string | undefined;
  submitsAlone: boolean;
  focusField: (inputName: string) => void;
}

const View = createContext<FormView | undefined>(undefined);
const Controls = createContext<DrawControls>({});
const SummaryShown = createContext(false);
const There = createContext(nobody);

export const ViewProvider = View;
export const ControlsProvider = Controls;
export const SummaryShownProvider = SummaryShown;
export const ThereProvider = There;

export const controlOf = (controls: DrawControls, name: string) =>
  Object.hasOwn(controls, name) ? controls[name] : undefined;

export const useForm = () => useContext(View)!;
export const useControls = () => useContext(Controls);
export const useThere = (field: string) => peopleAt(useContext(There), field);
export const useSummaryShown = () => useContext(SummaryShown);

export const partId = (id: string, inputName: string) => `${id}-${inputName}`;

export function useFormPart<T>(session: FormSession, pick: (state: FormState) => T): T {
  const [read] = useState(() => {
    let last: T | undefined;
    return () => {
      last = keepEqual(last, pick(session.read()));
      return last;
    };
  });
  return useSyncExternalStore(session.subscribe, read, read);
}

export function useFieldState(session: FormSession, key: string): FieldState {
  const [read] = useState(() => {
    let last: FieldState | undefined;
    return () => {
      last = session.field(key) ?? last;
      return last!;
    };
  });
  return useSyncExternalStore(session.subscribe, read, read);
}

export interface OwnForm {
  session: FormSession;
  isSummaryShown: () => boolean;
  give: (next: FormSessionOptions) => void;
  follow: (next: FormSessionOptions) => void;
}

export const createOwnForm = (first: FormSessionOptions): OwnForm => {
  let given = first;
  let errorsGiven = 0;
  let lastErrors = first.errors;
  const session = createFormSession(() => given);
  const sinceNow = () => session.read().attempt + errorsGiven;
  const hasProblems = () => session.read().problems.length > 0;
  let since = sinceNow();
  let isShown = hasProblems();
  session.subscribe(() => {
    const next = sinceNow();
    isShown = hasProblems() && (isShown || next !== since);
    since = next;
  });
  return {
    session,
    isSummaryShown: () => isShown,
    give: (next: FormSessionOptions) => {
      given = next;
    },
    follow: (next: FormSessionOptions) => {
      const errors = keepEqual(lastErrors, next.errors);
      if (errors !== lastErrors) errorsGiven += 1;
      lastErrors = errors;
      session.follow({ ...given, ...next });
    },
  };
};
