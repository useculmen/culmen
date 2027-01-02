import type { MessageFile } from "./message-parts.ts";

const isRecord = (value: unknown): value is Readonly<Record<string, unknown>> =>
  typeof value === "object" && value !== null && !Array.isArray(value);

const kinds: Readonly<Record<string, MessageFile["kind"]>> = {
  image: "image",
  audio: "audio",
  video: "video",
  document: "document",
};

const protocols = new Set(["http:", "https:", "blob:", "data:"]);

const markup = /^[^,;]*[/+](?:x?html|xml)\b/i;

const base = "https://page.invalid";

export const safeUrl = (url: unknown) => {
  if (typeof url !== "string" || !URL.canParse(url, base)) return undefined;
  const parsed = new URL(url, base);
  if (!protocols.has(parsed.protocol)) return undefined;
  const isPage =
    parsed.protocol === "data:" &&
    !parsed.pathname.trimStart().toLowerCase().startsWith("image/") &&
    markup.test(parsed.pathname);
  return isPage ? undefined : url;
};

const textIn = (value: unknown) => (typeof value === "string" && value ? value : undefined);

const kindOf = (mediaType: string | undefined): MessageFile["kind"] =>
  kinds[mediaType?.split("/")[0] ?? ""] ?? "document";

const fileFrom = (
  id: string,
  kind: MessageFile["kind"],
  fields: { url?: unknown; mediaType?: unknown; name?: unknown },
): MessageFile => {
  const url = safeUrl(fields.url);
  const mediaType = textIn(fields.mediaType);
  const name = textIn(fields.name);
  return {
    id,
    kind,
    ...(url === undefined ? {} : { url }),
    ...(mediaType === undefined ? {} : { mediaType }),
    ...(name === undefined ? {} : { name }),
  };
};

const isLength = (value: unknown): value is number =>
  typeof value === "number" && Number.isFinite(value) && value >= 1;

export const mediaSize = ({
  width,
  height,
}: {
  width?: unknown;
  height?: unknown;
}): { width: number; height: number } | undefined =>
  isLength(width) && isLength(height)
    ? { width: Math.round(width), height: Math.round(height) }
    : undefined;

const dataUrl = (mediaType: unknown, bytes: unknown) =>
  textIn(mediaType) && textIn(bytes) ? `data:${mediaType};base64,${bytes}` : undefined;

const textUrl = (mediaType: unknown, text: string) =>
  `data:${textIn(mediaType) ?? "text/plain"};charset=utf-8,${encodeURIComponent(text)}`;

export const mediaFile = (part: unknown, id: string): MessageFile | undefined => {
  if (!isRecord(part) || typeof part.type !== "string" || !Object.hasOwn(kinds, part.type))
    return undefined;
  const { source, metadata } = part;
  if (!isRecord(source)) return undefined;
  const mediaType = source.mimeType;
  const about = isRecord(metadata) ? metadata : {};
  return {
    ...fileFrom(id, kinds[part.type]!, {
      mediaType,
      url:
        source.type === "data"
          ? dataUrl(mediaType, source.value)
          : source.type === "url"
            ? source.value
            : undefined,
      name: about.filename ?? about.name,
    }),
    ...mediaSize(about),
  };
};

export const contentBlockFile = (block: unknown, id: string): MessageFile | undefined => {
  if (!isRecord(block)) return undefined;
  const { type, data, mimeType, uri, name, resource } = block;
  if (type === "image" || type === "audio")
    return fileFrom(id, type, { mediaType: mimeType, url: dataUrl(mimeType, data) });
  if (type === "resource_link")
    return fileFrom(id, kindOf(textIn(mimeType)), { mediaType: mimeType, url: uri, name });
  if (type !== "resource" || !isRecord(resource)) return undefined;
  const { blob, text } = resource;
  if (typeof blob !== "string" && typeof text !== "string") return undefined;
  return fileFrom(id, kindOf(textIn(resource.mimeType)), {
    mediaType: resource.mimeType,
    url:
      typeof text === "string"
        ? textUrl(resource.mimeType, text)
        : dataUrl(resource.mimeType, blob),
    name: textIn(resource.uri)?.split("/").at(-1),
  });
};

export const filesIn = (
  content: unknown,
  id: string,
  read: typeof mediaFile = mediaFile,
): readonly MessageFile[] =>
  Array.isArray(content)
    ? content.flatMap((part: unknown, index) => read(part, `${id}/file-${index}`) ?? [])
    : [];
