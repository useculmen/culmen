export const isComposingKey = ({
  isComposing,
  keyCode,
}: Pick<KeyboardEvent, "isComposing"> & Partial<Pick<KeyboardEvent, "keyCode">>): boolean =>
  isComposing || keyCode === 229;
