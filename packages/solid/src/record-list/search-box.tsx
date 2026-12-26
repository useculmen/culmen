import { recordListMessages, type ChangeDetails } from "@culmen/core";
import { sentAfter } from "@culmen/core/engines/records";
import { searchIcon } from "@culmen/icons";
import { createEffect, createSignal, onCleanup, untrack } from "solid-js";
import { Icon } from "../icon/icon.tsx";
import { InputGroup } from "../input-group/input-group.tsx";
import { useMessages } from "../locale/locale.tsx";

export function SearchBox(props: {
  view: string | null;
  query: string;
  wait: number;
  onSearch: (query: string, details: ChangeDetails) => void;
}) {
  const { t } = useMessages(recordListMessages);
  const [draft, setDraft] = createSignal(untrack(() => props.query));
  let timer: ReturnType<typeof setTimeout> | undefined;
  let sent: readonly string[] = [];
  const search = (query: string, details: ChangeDetails) => {
    const before = sent;
    if (query !== (before.at(-1) ?? props.query)) sent = [...before, query];
    props.onSearch(query, details);
    if (!details.canceled) return;
    sent = before;
    setDraft(sent.at(-1) ?? props.query);
  };
  createEffect(
    () => ({ view: props.view, query: props.query }),
    ({ view, query }, last) => {
      if (view === last?.view) {
        if (query === last.query) return;
        const left = sentAfter(sent, query);
        sent = left ?? [];
        if (left) return;
      }
      clearTimeout(timer);
      sent = [];
      setDraft(query);
    },
  );
  onCleanup(() => clearTimeout(timer));
  return (
    <InputGroup
      class="culmen-record-list__search"
      label={<span class="culmen-visually-hidden">{t("recordList.search")}</span>}
      placeholder={t("recordList.search")}
      type="search"
      size="sm"
      start={<Icon icon={searchIcon} size="sm" decorative />}
      value={draft()}
      onValueChange={(query, details) => {
        clearTimeout(timer);
        setDraft(query);
        if (props.wait > 0) timer = setTimeout(() => search(query, details), props.wait);
        else search(query, details);
      }}
    />
  );
}
