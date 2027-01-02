import { fileViewerMessages, languageOf, readTable } from "@culmen/core";
import { createMemo, For, Show } from "solid-js";
import { useMessages } from "../locale/locale.tsx";
import { Table } from "../table/table.tsx";

export function FileTable(props: {
  fileName: string;
  mediaType: string | undefined;
  text: string;
}) {
  const { t } = useMessages(fileViewerMessages);
  const isTabbed = () =>
    languageOf(props.fileName) === "tsv" ||
    !!props.mediaType?.startsWith("text/tab-separated-values");
  const table = createMemo(() => readTable(props.text, isTabbed()));
  const align = (index: number) => (table().numeric[index] ? "end" : "start");
  return (
    <>
      <div class="culmen-file-viewer__table" role="region" aria-label={props.fileName} tabindex="0">
        <Table.Root density="compact">
          <Table.Head>
            <Table.Row>
              <For each={table().header} keyed={false}>
                {(cell, index) => <Table.Header align={align(index)}>{cell()}</Table.Header>}
              </For>
            </Table.Row>
          </Table.Head>
          <Table.Body>
            <For each={table().rows} keyed={false}>
              {(row) => (
                <Table.Row>
                  <For each={row()} keyed={false}>
                    {(cell, index) => <Table.Cell align={align(index)}>{cell()}</Table.Cell>}
                  </For>
                </Table.Row>
              )}
            </For>
          </Table.Body>
        </Table.Root>
      </div>
      <Show when={table().more}>
        <p class="culmen-file-viewer__more">{t("fileViewer.more")}</p>
      </Show>
    </>
  );
}
