export const artifactStatuses = ["writing", "ready", "failed"] as const;

export type ArtifactStatus = (typeof artifactStatuses)[number];

export const artifactKinds = ["document", "code", "image", "page"] as const;

export type ArtifactKind = (typeof artifactKinds)[number];

export interface ArtifactVersionRow {
  version: number;
  status?: ArtifactStatus;
  note?: string;
}

export interface ArtifactView {
  value: string;
  label: string;
}

export interface ArtifactRow {
  id: string;
  title: string;
  kind: string;
  versions: readonly ArtifactVersionRow[];
  views?: readonly ArtifactView[];
}

export interface ArtifactShown {
  id: string;
  version: number | null;
  view: string | null;
}

export interface ArtifactPlace {
  version: number | null;
  newest: number | null;
  reading: boolean;
}

export interface ArtifactNews {
  id: string;
  title: string;
  version: number;
  versions: number;
  status: Exclude<ArtifactStatus, "writing">;
}

type Versioned = Pick<ArtifactRow, "versions">;

export const isArtifactKind = (kind: string): kind is ArtifactKind =>
  artifactKinds.some((known) => known === kind);

export const artifactKey = ({ id, version, view }: ArtifactShown) =>
  JSON.stringify([id, version, view]);

export const orderedVersions = ({ versions }: Versioned) =>
  versions.toSorted((a, b) => a.version - b.version);

export const newestVersion = (row: Versioned) => orderedVersions(row).at(-1);

export const copyArtifacts = (items: readonly ArtifactRow[]): ArtifactRow[] =>
  items.map(({ id, title, kind, versions, views }) => ({
    id,
    title,
    kind,
    versions: versions.map((entry) => ({ ...entry })),
    views: views?.map((entry) => ({ ...entry })) ?? [],
  }));

export const versionBeside = (row: Versioned, version: number | null, step: 1 | -1) => {
  const versions = orderedVersions(row).map((entry) => entry.version);
  const index = versions.findIndex((entry) => entry === version);
  return index === -1 ? undefined : versions[index + step];
};

export const versionToShow = (row: Versioned, place?: ArtifactPlace): number | null => {
  const newest = newestVersion(row)?.version ?? null;
  if (!place || (place.version === place.newest && !place.reading)) return newest;
  return row.versions.some(({ version }) => version === place.version) ? place.version : newest;
};

export const artifactNews = (
  before: readonly ArtifactRow[],
  after: readonly ArtifactRow[],
): ArtifactNews[] => {
  const known = new Map(before.map((row) => [row.id, newestVersion(row)]));
  return after.flatMap((row) => {
    const newest = newestVersion(row);
    if (!newest || newest.status === "writing") return [];
    const last = known.get(row.id);
    if (last && last.status !== "writing" && last.version >= newest.version) return [];
    const { id, title, versions } = row;
    return [
      {
        id,
        title,
        version: newest.version,
        versions: versions.length,
        status: newest.status ?? "ready",
      },
    ];
  });
};
