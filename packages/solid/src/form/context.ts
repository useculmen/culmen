import { createContext, useContext, type Accessor } from "solid-js";
import type { JSX } from "@solidjs/web";
import type { FormSession, FormState, FormTranslate, ListField } from "@culmen/core/engines/form";
import type { ShownPeople } from "@culmen/core/engines/together";
import type { HeadingLevel } from "../heading/heading.tsx";

export type DrawControl = (control: never) => JSX.Element;

export interface FormView {
  id: string;
  there: Accessor<ShownPeople>;
  session: FormSession;
  state: Accessor<FormState>;
  t: FormTranslate;
  rowLabel: (field: ListField, index: number) => string;
  controls: () => Readonly<Record<string, DrawControl | undefined>>;
  locale: Accessor<string | undefined>;
  resets: Accessor<number>;
  isDisabled: () => boolean;
  isReady: () => boolean;
  savesOnChange: () => boolean;
  showsSummary: () => boolean;
  stepLevel: () => HeadingLevel;
  submitLabel: () => string | undefined;
  focusField: (inputName: string) => void;
}

const View = createContext<FormView>();

export const ViewProvider = View;

export const useForm = () => useContext(View);

export const partId = (id: string, inputName: string) => `${id}-${inputName}`;

export const controlOf = ({ controls }: FormView, name: string) =>
  Object.hasOwn(controls(), name) ? controls()[name] : undefined;
