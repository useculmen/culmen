export const keptByOptions = <T, O>(create: (locale: string | undefined, options: O) => T) => {
  const kept = new Map<string, T>();
  return (locale: string | undefined, options: O): T => {
    const key = JSON.stringify([locale, options]);
    const known = kept.get(key) ?? create(locale, options);
    kept.set(key, known);
    return known;
  };
};

export const numberFormat = keptByOptions(
  (locale, options: Intl.NumberFormatOptions) => new Intl.NumberFormat(locale, options),
);
export const pluralRules = keptByOptions(
  (locale, options: Intl.PluralRulesOptions) => new Intl.PluralRules(locale, options),
);
export const relativeFormat = keptByOptions(
  (locale, options: Intl.RelativeTimeFormatOptions) => new Intl.RelativeTimeFormat(locale, options),
);
export const listFormat = keptByOptions(
  (locale, options: Intl.ListFormatOptions) => new Intl.ListFormat(locale, options),
);
