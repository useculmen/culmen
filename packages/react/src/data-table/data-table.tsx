"use client";

import { dataTableMessages } from "@culmen/core";
import { useLayoutEffect, useMemo, useState } from "react";
import { useMessages } from "../locale/locale.tsx";
import { createTableEngine, type OwnState } from "./table-engine.ts";
import { TableView } from "./table-view.tsx";
import type { DataTableProps } from "./types.ts";

export function DataTable<T extends object>(props: DataTableProps<T>) {
  const { t } = useMessages(dataTableMessages);
  const [changed, setChanged] = useState<OwnState>();
  const [engine] = useState(() => createTableEngine(props, t, setChanged));
  const own = changed ?? engine.own;
  const shown = useMemo(() => engine.read(props, own), [engine, props, own]);
  useLayoutEffect(() => engine.commit(shown, t));
  return <TableView shown={shown} engine={engine} />;
}
