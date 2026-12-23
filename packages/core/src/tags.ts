export interface AddedTags {
  tags: string[];
  added: string[];
  repeated: string[];
  left: string[];
}

const keyOf = (tag: string) => tag.toLocaleLowerCase();

export function addTags(tags: readonly string[], text: string, max = Infinity): AddedTags {
  const known = new Set(tags.map(keyOf));
  const added: string[] = [];
  const repeated: string[] = [];
  const left: string[] = [];
  for (const part of text.split(/[,\n\t]/)) {
    const tag = part.trim();
    if (tag === "") continue;
    if (known.has(keyOf(tag))) repeated.push(tag);
    else if (tags.length + added.length >= max) left.push(tag);
    else {
      known.add(keyOf(tag));
      added.push(tag);
    }
  }
  return { tags: [...tags, ...added], added, repeated, left };
}
