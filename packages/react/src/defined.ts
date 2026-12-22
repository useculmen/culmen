export const defined = <T extends object>(options: T) =>
  Object.fromEntries(Object.entries(options).filter(([, option]) => option !== undefined));
