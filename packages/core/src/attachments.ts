import type { attachmentsMessages } from "./messages/attachments.ts";
import type { TranslateGroup } from "./translate.ts";

export type AttachmentStatus = "uploading" | "done" | "failed";

export interface Attachment {
  id: string;
  name: string;
  size: number;
  type: string;
  status?: AttachmentStatus;
  progress?: number;
  error?: string;
  preview?: string | Blob;
}

export interface AttachmentLimits {
  accept?: string | readonly string[] | undefined;
  maxFileSize?: number | undefined;
  maxFiles?: number | undefined;
}

export type AttachmentRejectionReason = "type" | "size" | "count";

export interface AttachmentRejection<T> {
  file: T;
  reason: AttachmentRejectionReason;
}

const acceptTokens = (accept: AttachmentLimits["accept"]) =>
  (typeof accept === "string" ? accept.split(",") : (accept ?? []))
    .map((token) => token.trim().toLowerCase())
    .filter(Boolean);

type FileLike = Pick<Attachment, "name" | "size" | "type">;

const accepts = (file: FileLike, tokens: readonly string[]) => {
  if (tokens.length === 0) return true;
  const name = file.name.toLowerCase();
  const type = file.type.split(";")[0]!.trim().toLowerCase();
  return tokens.some((token) => {
    if (token.startsWith(".")) return name.endsWith(token);
    return token.endsWith("/*") ? type.startsWith(token.slice(0, -1)) : type === token;
  });
};

export const checkAttachments = <T extends FileLike>(
  files: readonly T[],
  attached: number,
  limits: AttachmentLimits,
): { accepted: T[]; rejected: AttachmentRejection<T>[] } => {
  const tokens = acceptTokens(limits.accept);
  const accepted: T[] = [];
  const rejected: AttachmentRejection<T>[] = [];
  for (const file of files) {
    const reason: AttachmentRejectionReason | undefined = !accepts(file, tokens)
      ? "type"
      : limits.maxFileSize !== undefined && file.size > limits.maxFileSize
        ? "size"
        : limits.maxFiles !== undefined && attached + accepted.length >= limits.maxFiles
          ? "count"
          : undefined;
    if (reason) rejected.push({ file, reason });
    else accepted.push(file);
  }
  return { accepted, rejected };
};

export interface PastePolicyOptions {
  maxPasteLength?: number | undefined;
}

export const pastePolicy = (
  text: string,
  { maxPasteLength }: PastePolicyOptions = {},
): "text" | "attachment" =>
  maxPasteLength !== undefined && text.length > maxPasteLength ? "attachment" : "text";

const sizeUnits = ["byte", "kilobyte", "megabyte", "gigabyte", "terabyte"] as const;

export const formatFileSize = (bytes: number, locale?: string): string => {
  let value = bytes;
  let unit = 0;
  while (Math.round(value) >= 1000 && unit < sizeUnits.length - 1) {
    value /= 1000;
    unit++;
  }
  return new Intl.NumberFormat(locale, {
    style: "unit",
    unit: sizeUnits[unit],
    unitDisplay: unit === 0 ? "long" : "short",
    maximumFractionDigits: unit > 0 && value < 10 ? 1 : 0,
  }).format(value);
};

export const describeRejections = (
  rejected: readonly AttachmentRejection<Pick<Attachment, "name">>[],
  limits: AttachmentLimits,
  t: TranslateGroup<typeof attachmentsMessages>,
  locale?: string,
): string => {
  const reasons = rejected.map(({ file: { name }, reason }) =>
    reason === "type"
      ? t("attachments.rejectedType", { name })
      : reason === "size"
        ? t("attachments.rejectedSize", {
            name,
            max: formatFileSize(limits.maxFileSize ?? 0, locale),
          })
        : t("attachments.rejectedCount", { count: limits.maxFiles ?? 0 }),
  );
  return [...new Set(reasons)].join(" ");
};
