import {
  Actions,
  Back,
  Fields,
  Problems,
  Root,
  Status,
  Steps,
  Submit,
  WholeForm,
} from "./form.tsx";

export const Form = Object.assign(WholeForm, {
  Root,
  Steps,
  Problems,
  Fields,
  Actions,
  Back,
  Submit,
  Status,
});
export type * from "./types.ts";
