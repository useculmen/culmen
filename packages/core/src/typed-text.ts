let isWriting = false;

export const isWritingText = () => isWriting;

export const createComposition = () => {
  let composing: PromiseWithResolvers<void> | undefined;
  return {
    start: () => {
      composing ??= Promise.withResolvers();
    },
    end: () => {
      composing?.resolve();
      composing = undefined;
    },
    ended: () => composing?.promise,
  };
};

const isAtEnd = ({ selectionStart, value }: HTMLInputElement) => selectionStart === value.length;

export const canFormatTyped = (input: HTMLInputElement, event: Event) => {
  const { inputType, isComposing } = event as Partial<InputEvent>;
  if (isComposing || (inputType && !inputType.startsWith("insert"))) return false;
  return !input.matches(":focus") || (isAtEnd(input) && !/[^\p{L}\p{N}]$/u.test(input.value));
};

export const writeTyped = (input: HTMLInputElement, text: string) => {
  const { value } = input;
  if (value === text) return;
  if (input.matches(":focus")) {
    const longest = Math.min(value.length, text.length);
    let start = 0;
    while (start < longest && value[start] === text[start]) start += 1;
    let after = 0;
    while (after < longest - start && value.at(-1 - after) === text.at(-1 - after)) after += 1;
    isWriting = true;
    try {
      input.setSelectionRange(start, value.length - after);
      const added = text.slice(start, text.length - after);
      if (added) document.execCommand("insertText", false, added);
      else document.execCommand("delete");
    } finally {
      isWriting = false;
    }
  }
  if (input.value !== text) input.value = text;
  if (input.matches(":focus")) input.setSelectionRange(text.length, text.length);
};
