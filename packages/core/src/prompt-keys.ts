export const hasCommandKey = (event: KeyboardEvent): boolean =>
  /Mac|iPhone|iPad|iPod/.test(navigator.platform)
    ? event.metaKey && !event.ctrlKey
    : event.ctrlKey && !event.metaKey;
