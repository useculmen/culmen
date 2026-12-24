import "@culmen/css/command-palette.css";
import {
  channelIcon,
  messageIcon,
  notificationIcon,
  bookmarkIcon,
  personIcon,
} from "@culmen/icons";
import type { CommandPaletteData } from "@culmen/core";
import { CommandPalette } from "@culmen/react/command-palette";
import { useMemo, useRef } from "react";
import { plain, whereInUrl } from "../chat/chat.ts";
import { personIn, useChat, useChatState, useWhere } from "../chat/use-chat.ts";
import { headingOnScreen } from "../focus.ts";

export function Search(props: { open: boolean; onOpenChange: (open: boolean) => void }) {
  const chat = useChat();
  const places = useChatState((state) => state.places);
  const [, go] = useWhere();
  const hasMoved = useRef(false);

  const items = useMemo((): CommandPaletteData => {
    const all = (kind: "channel" | "person") =>
      places
        .filter((place) => place.kind === kind)
        .map(({ id, name }) => ({
          value: id,
          label: name,
          icon: kind === "channel" ? channelIcon : personIcon,
        }));
    return [
      { value: "activity", label: "Activity", icon: notificationIcon },
      { value: "saved", label: "Saved", icon: bookmarkIcon },
      { type: "group", label: "Channels", items: all("channel") },
      { type: "group", label: "People and agents", items: all("person") },
    ];
  }, [places]);

  const search = async (query: string, { signal }: { signal: AbortSignal }) => {
    if (!query.trim()) return [];
    const found = await chat.search(query, signal);
    const { people } = chat.read();
    if (found.length === 0) return [];
    return [
      {
        type: "group" as const,
        label: "Messages",
        items: found.map(({ where, entry }) => ({
          value: whereInUrl.serialize(where) ?? where.place,
          label: `${personIn(people, entry.author).name}: ${plain(entry.text).split("\n")[0]}`,
          icon: messageIcon,
        })),
      },
    ];
  };

  return (
    <CommandPalette
      shortcut="mod+k"
      label="Search"
      placeholder="Search messages, channels and people"
      items={items}
      search={search}
      open={props.open}
      onOpenChange={props.onOpenChange}
      onAction={(value) => {
        hasMoved.current = true;
        go(whereInUrl.parse(value));
      }}
      finalFocus={() => {
        if (!hasMoved.current) return null;
        hasMoved.current = false;
        const heading = headingOnScreen();
        if (heading) heading.tabIndex = -1;
        return heading;
      }}
    />
  );
}
