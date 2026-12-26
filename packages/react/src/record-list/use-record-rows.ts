import type { GridOrder, RowSource } from "@culmen/core/engines/grid";
import {
  createRecordRows,
  type RecordRows,
  type RecordRowsState,
} from "@culmen/core/engines/records";
import { useEffectEvent, useLayoutEffect, useRef, useState } from "react";
import { useKept } from "../use-kept.ts";

const nothingLoaded = {
  rows: [],
  total: null,
  page: 1,
  loading: true,
  failed: false,
  outdated: false,
};

export function useRecordRows<T>(
  source: RowSource<T> | undefined,
  order: GridOrder,
  page: number,
  pageSize: number,
  onPastEnd: (asked: number, last: number) => void,
) {
  const [held, setHeld] = useState<{ source: RowSource<T>; state: RecordRowsState<T> }>();
  const records = useRef<RecordRows<T>>(null);
  const asked = useRef(1);
  const wanted = useKept({ order, page, pageSize });
  const follow = useEffectEvent((from: RowSource<T>, state: RecordRowsState<T>) => {
    setHeld({ source: from, state });
    if (!state.loading && !state.failed && state.page < asked.current)
      onPastEnd(asked.current, state.page);
  });
  const heldFrom = useEffectEvent((from: RowSource<T>) =>
    held?.source === from ? held.state : undefined,
  );
  useLayoutEffect(() => {
    if (!source) return;
    const rows = createRecordRows<T>(source, (state) => follow(source, state), heldFrom(source));
    records.current = rows;
    return () => {
      records.current = null;
      rows.destroy();
    };
  }, [source]);
  useLayoutEffect(() => {
    if (!source) return;
    asked.current = wanted.page;
    records.current?.ask(wanted.order, wanted.page, wanted.pageSize);
  }, [source, wanted]);
  const loaded: RecordRowsState<T> = held?.source === source && held ? held.state : nothingLoaded;
  return {
    loaded,
    retry: () => records.current?.retry(),
    refresh: () => records.current?.refresh(),
  };
}
