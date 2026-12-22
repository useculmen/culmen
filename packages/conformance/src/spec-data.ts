import type { ChildComponent, ComponentSpec, DataValues } from "@culmen/core";

type Rendered<T, Child> = T extends ChildComponent
  ? Child
  : T extends object
    ? { [K in keyof T]: Rendered<T[K], Child> }
    : T;

type Data<S extends ComponentSpec, Child> = Rendered<DataValues<NonNullable<S["data"]>>, Child>;

type RequiredKeys<T> = {
  [K in keyof T]-?: Record<never, never> extends Pick<T, K> ? never : K;
}[keyof T];

export type DataMatches<S extends ComponentSpec, Props, Child> = [
  Exclude<keyof Data<S, Child>, keyof Props>,
] extends [never]
  ? Data<S, Child> extends Pick<Props, keyof Data<S, Child> & keyof Props>
    ? [RequiredKeys<Props>] extends [RequiredKeys<Data<S, Child>>]
      ? true
      : { missing: Exclude<RequiredKeys<Props>, RequiredKeys<Data<S, Child>>> }
    : "a value the spec allows does not fit the prop"
  : { unknown: Exclude<keyof Data<S, Child>, keyof Props> };

export type AllMatch<T extends Record<string, true>> = T;
