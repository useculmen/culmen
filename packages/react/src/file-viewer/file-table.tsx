"use client";

import { fileViewerMessages, languageOf, readTable } from "@culmen/core";
import { memo, useMemo } from "react";
import { useMessages } from "../locale/locale.tsx";
import { Table } from "../table/index.ts";

interface FileRowProps {
  cells: readonly string[];
  numeric: readonly boolean[];
}

const sameItems = <T,>(before: readonly T[], after: readonly T[]) =>
  before.length === after.length && before.every((item, index) => item === after[index]);

const FileRow = memo(
  function FileRow({ cells, numeric }: FileRowProps) {
    return (
      <Table.Row>
        {cells.map((cell, index) => (
          <Table.Cell key={index} align={numeric[index] ? "end" : "start"}>
            {cell}
          </Table.Cell>
        ))}
      </Table.Row>
    );
  },
  (before, after) =>
    sameItems(before.cells, after.cells) && sameItems(before.numeric, after.numeric),
);

interface FileTableProps {
  fileName: string;
  mediaType: string | undefined;
  text: string;
}

export function FileTable({ fileName, mediaType, text }: FileTableProps) {
  const { t } = useMessages(fileViewerMessages);
  const isTabbed =
    languageOf(fileName) === "tsv" || !!mediaType?.startsWith("text/tab-separated-values");
  const table = useMemo(() => readTable(text, isTabbed), [text, isTabbed]);
  return (
    <>
      <div className="culmen-file-viewer__table" role="region" aria-label={fileName} tabIndex={0}>
        <Table.Root density="compact">
          <Table.Head>
            <Table.Row>
              {table.header.map((cell, index) => (
                <Table.Header key={index} align={table.numeric[index] ? "end" : "start"}>
                  {cell}
                </Table.Header>
              ))}
            </Table.Row>
          </Table.Head>
          <Table.Body>
            {table.rows.map((cells, index) => (
              <FileRow key={index} cells={cells} numeric={table.numeric} />
            ))}
          </Table.Body>
        </Table.Root>
      </div>
      {table.more && <p className="culmen-file-viewer__more">{t("fileViewer.more")}</p>}
    </>
  );
}
