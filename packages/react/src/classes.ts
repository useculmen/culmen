export const classes = (...names: (string | undefined)[]) => names.filter(Boolean).join(" ");
