export interface ClipboardHandlers {
  onCopy: (event: ClipboardEvent) => void;
  onPaste: (event: ClipboardEvent) => void;
}

export const watchClipboard = (
  takesClipboard: (place: Element) => boolean,
  { onCopy, onPaste }: ClipboardHandlers,
) => {
  const listening = new AbortController();
  const whileFocused = (handle: (event: ClipboardEvent) => void) => (event: ClipboardEvent) => {
    const places = [event.composedPath()[0], document.activeElement];
    if (places.some((place) => place instanceof Element && takesClipboard(place))) handle(event);
  };
  const { signal } = listening;
  document.addEventListener("copy", whileFocused(onCopy), { signal });
  document.addEventListener("cut", whileFocused(onCopy), { signal });
  document.addEventListener("paste", whileFocused(onPaste), { signal });
  return () => listening.abort();
};
