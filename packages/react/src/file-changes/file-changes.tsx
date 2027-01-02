"use client";

import { fileChangesMessages, type FileChange } from "@culmen/core";
import { memo, useCallback, useId, useLayoutEffect, useRef } from "react";
import { classes } from "../classes.ts";
import { useMessages } from "../locale/locale.tsx";
import type { FileChangesProps } from "./types.ts";

interface FileProps {
  path: string;
  status: FileChange["status"];
  additions: number | undefined;
  deletions: number | undefined;
  onSelect: ((path: string) => void) | undefined;
}

const File = memo(function File({ path, status, additions, deletions, onSelect }: FileProps) {
  const { t } = useMessages(fileChangesMessages);
  return (
    <li className="culmen-file-changes__file" data-status={status}>
      {onSelect ? (
        <button
          className="culmen-file-changes__path"
          translate="no"
          type="button"
          onClick={() => onSelect(path)}
        >
          {path}
        </button>
      ) : (
        <span className="culmen-file-changes__path" translate="no">
          {path}
        </span>
      )}
      <span className="culmen-file-changes__status">{t(`fileChanges.${status}`)}</span>
      <span className="culmen-file-changes__stats">
        {!!additions && <span className="culmen-file-changes__added">+{additions}</span>}
        {!!deletions && <span className="culmen-file-changes__removed">−{deletions}</span>}
      </span>
    </li>
  );
});

export function FileChanges({ files, title, onSelect, className, ...rest }: FileChangesProps) {
  const { t } = useMessages(fileChangesMessages);
  const titleId = useId();
  const latest = useRef({ files, onSelect });
  useLayoutEffect(() => {
    latest.current = { files, onSelect };
  });
  const select = useCallback((path: string) => {
    const file = latest.current.files.find((other) => other.path === path);
    if (file) latest.current.onSelect?.(file);
  }, []);
  return (
    <section
      {...rest}
      className={classes("culmen-file-changes", className)}
      aria-labelledby={titleId}
    >
      <p className="culmen-file-changes__title" id={titleId}>
        {title ?? t("fileChanges.summary", { count: files.length })}
      </p>
      <ul className="culmen-file-changes__files">
        {files.map(({ path, status, additions, deletions }) => (
          <File
            key={path}
            path={path}
            status={status}
            additions={additions}
            deletions={deletions}
            onSelect={onSelect && select}
          />
        ))}
      </ul>
    </section>
  );
}
