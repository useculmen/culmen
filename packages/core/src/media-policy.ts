export type MediaKind = "image" | "video" | "audio";

export type MediaPolicy =
  | readonly string[]
  | ((url: string, kind: MediaKind) => string | undefined);

export const allowedMediaUrl = (
  url: unknown,
  kind: MediaKind,
  policy: MediaPolicy = [],
): string | undefined => {
  if (typeof url !== "string") return undefined;
  if (typeof policy === "function") return policy(url, kind);
  try {
    const { protocol, origin } = new URL(url);
    return (protocol === "https:" || protocol === "http:") && policy.includes(origin)
      ? url
      : undefined;
  } catch {
    return undefined;
  }
};

const ownPicture = /^data:image\//i;

const ownRecording =
  /^data:(?:audio|video)\/(?![^,]*mpegurl)[^,]*;base64,(?!I0VYVE0z)[a-z0-9+/]{8}/i;

export const holdsMedia = (url: string, kind: MediaKind): boolean =>
  URL.canParse(url) &&
  (url.startsWith("blob:") ||
    (kind === "image" ? ownPicture : ownRecording).test(new URL(url).href));
