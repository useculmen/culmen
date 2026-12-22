import type { ChangeDetails, ChildComponent, ComponentSpec, DataValues } from "@culmen/core";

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

type At<Props, Name> = Name extends keyof Props ? Props[Name] : never;

type Same<A, B> = [NonNullable<A>, NonNullable<B>] extends [NonNullable<B>, NonNullable<A>]
  ? true
  : false;

type Control<
  Props,
  Value extends string,
  Names extends readonly [initial: string, change: string],
> = [Value | Names[number]] extends [keyof Props]
  ? NonNullable<At<Props, Names[1]>> extends (value: infer V, details: infer D) => void
    ? [D] extends [ChangeDetails]
      ? [Same<V, At<Props, Value>>, Same<V, At<Props, Names[0]>>] extends [true, true]
        ? true
        : "the value, its default and the callback hold different types"
      : "the callback gets no ChangeDetails"
    : "the change prop is no callback"
  : { missing: Exclude<Value | Names[number], keyof Props> };

export type Controls<S extends ComponentSpec, Props> = {
  [K in keyof S["state"] & string]: Control<
    Props,
    K,
    [`default${Capitalize<K>}`, `on${Capitalize<K>}Change`]
  >;
}[keyof S["state"] & string];

export type AllMatch<T extends Record<string, true>> = T;
