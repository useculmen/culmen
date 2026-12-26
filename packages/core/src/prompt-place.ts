const anchor = "\u200b";

export const placeOf = (editor: HTMLElement, offset: number): [Node, number] => {
  let left = offset;
  for (const child of editor.childNodes) {
    if (child instanceof Text) {
      const length = child.data.replaceAll(anchor, "").length;
      if (left <= length) {
        let index = child.data.startsWith(anchor) ? 1 : 0;
        for (let passed = 0; passed < left; index += 1)
          if (child.data[index] !== anchor) passed += 1;
        return [child, index];
      }
      left -= length;
    } else if (!(child instanceof HTMLBRElement)) left -= 1;
  }
  return [editor, 0];
};

export const selectPlaces = (
  editor: HTMLElement,
  { start, end }: { start: number; end: number },
): void => getSelection()?.setBaseAndExtent(...placeOf(editor, start), ...placeOf(editor, end));
