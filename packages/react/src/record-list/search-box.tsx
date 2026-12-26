"use client";

import { recordListMessages, type ChangeDetails } from "@culmen/core";
import { sentAfter } from "@culmen/core/engines/records";
import { searchIcon } from "@culmen/icons";
import { useEffect, useEffectEvent, useState } from "react";
import { Icon } from "../icon/icon.tsx";
import { InputGroup } from "../input-group/input-group.tsx";
import { useMessages } from "../locale/locale.tsx";

interface SearchBoxProps {
  view: string | null;
  query: string;
  wait: number;
  onSearch: (query: string, details: ChangeDetails) => void;
}

interface Typing {
  view: string | null;
  query: string;
  draft: string;
  sent: readonly string[];
  waiting: ChangeDetails | null;
}

const settled = (view: string | null, query: string): Typing => ({
  view,
  query,
  draft: query,
  sent: [],
  waiting: null,
});

export function SearchBox({ view, query, wait, onSearch }: SearchBoxProps) {
  const { t } = useMessages(recordListMessages);
  const [typing, setTyping] = useState(() => settled(view, query));
  const { draft, waiting } = typing;
  if (typing.view !== view || typing.query !== query) {
    const sent = typing.view === view ? sentAfter(typing.sent, query) : null;
    setTyping(sent ? { ...typing, query, sent } : settled(view, query));
  }

  const search = (text: string, details: ChangeDetails) => {
    const before = typing.sent;
    const sent = text === (before.at(-1) ?? query) ? before : [...before, text];
    setTyping((last) => ({ ...last, draft: text, sent, waiting: null }));
    onSearch(text, details);
    if (details.canceled)
      setTyping((last) => ({ ...last, draft: before.at(-1) ?? last.query, sent: before }));
  };
  const searchLater = useEffectEvent((details: ChangeDetails) => search(draft, details));
  useEffect(() => {
    if (!waiting) return;
    const timer = setTimeout(() => searchLater(waiting), wait);
    return () => clearTimeout(timer);
  }, [waiting, wait]);

  return (
    <InputGroup
      className="culmen-record-list__search"
      label={<span className="culmen-visually-hidden">{t("recordList.search")}</span>}
      placeholder={t("recordList.search")}
      type="search"
      size="sm"
      start={<Icon icon={searchIcon} size="sm" decorative />}
      value={draft}
      onValueChange={(text, details) => {
        if (wait > 0) setTyping((last) => ({ ...last, draft: text, waiting: details }));
        else search(text, details);
      }}
    />
  );
}
