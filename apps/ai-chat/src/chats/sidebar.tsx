import "@culmen/css/highlight.css";
import "@culmen/css/input-group.css";
import "@culmen/css/sidebar.css";
import "@culmen/css/text.css";
import "@culmen/css/visually-hidden.css";
import { findMatches } from "@culmen/core";
import {
  addIcon,
  deleteIcon,
  editIcon,
  moonIcon,
  pinIcon,
  sunIcon,
  unpinIcon,
} from "@culmen/icons";
import { Highlight } from "@culmen/solid/highlight";
import { Icon } from "@culmen/solid/icon";
import { InputGroup } from "@culmen/solid/input-group";
import { Sidebar, useSidebar } from "@culmen/solid/sidebar";
import { Text } from "@culmen/solid/text";
import { useTheme } from "@culmen/solid/theme";
import { VisuallyHidden } from "@culmen/solid/visually-hidden";
import { createMemo, createSignal, For, Show, useContext } from "solid-js";
import { textOf, turnsOf, shownVersion, type Chat } from "./chat.ts";
import { ChatsContext } from "./store.ts";

const contentOf = (chat: Chat) =>
  turnsOf(chat)
    .map(shownVersion)
    .flatMap(({ prompt, answers }) => [prompt, ...answers.map(({ parts }) => textOf(parts))])
    .join("\n");

const nextFrame = () => new Promise(requestAnimationFrame);

const focusReturned = async () => {
  await nextFrame();
  await nextFrame();
};

export function ChatSidebar(props: {
  current: string | null;
  linkTo: (id: string | null) => { href: string; onClick: (event: MouseEvent) => void };
  onRename: (id: string) => void;
  onRemove: (id: string) => void;
}) {
  const chats = useContext(ChatsContext);
  const { narrow, setOpenNarrow } = useSidebar();
  const { resolvedMode, setMode } = useTheme();
  const [query, setQuery] = createSignal("");
  const isDark = () => resolvedMode() === "dark";
  const leaveFor = async (act: (id: string) => void, id: string) => {
    if (narrow()) {
      setOpenNarrow(false);
      await focusReturned();
    }
    act(id);
  };
  const found = createMemo(() => {
    const text = query().trim();
    if (!text) return chats.all;
    return chats.all.filter(
      (chat) =>
        findMatches(chat.title, text).length > 0 || findMatches(contentOf(chat), text).length > 0,
    );
  });
  const groups = createMemo(() =>
    [
      { label: "Pinned", chats: found().filter(({ pinned }) => pinned) },
      { label: "Chats", chats: found().filter(({ pinned }) => !pinned) },
    ].filter((group) => group.chats.length > 0),
  );
  return (
    <Sidebar.Root aria-label="Chats">
      <Sidebar.Header>
        <Sidebar.Menu>
          <Sidebar.MenuItem>
            <Sidebar.MenuLink
              {...props.linkTo(null)}
              icon={<Icon icon={addIcon} decorative />}
              current={props.current === null}
            >
              New chat
            </Sidebar.MenuLink>
          </Sidebar.MenuItem>
        </Sidebar.Menu>
        <InputGroup
          label={<VisuallyHidden>Search chats</VisuallyHidden>}
          placeholder="Search chats"
          type="search"
          size="sm"
          start={<Icon icon="search" decorative />}
          value={query()}
          onValueChange={setQuery}
        />
      </Sidebar.Header>
      <Sidebar.Content>
        <Show when={groups().length === 0}>
          <Text as="p" role="status" tone="muted" size="sm" class="no-chats">
            {query().trim() ? "No chat matches" : "Your chats show here"}
          </Text>
        </Show>
        <For each={groups()} keyed={(group) => group.label}>
          {(group) => (
            <Sidebar.Group label={group().label}>
              <Sidebar.Menu>
                <For each={group().chats} keyed={(chat) => chat.id}>
                  {(chat) => (
                    <Sidebar.MenuItem>
                      <Sidebar.MenuLink
                        {...props.linkTo(chat().id)}
                        current={props.current === chat().id}
                      >
                        <Highlight text={chat().title} query={query().trim()} />
                      </Sidebar.MenuLink>
                      <Sidebar.ItemActions>
                        <Sidebar.ItemMenu
                          aria-label={`Actions for ${chat().title}`}
                          items={[
                            {
                              id: "pin",
                              label: chat().pinned ? "Unpin" : "Pin",
                              icon: chat().pinned ? unpinIcon : pinIcon,
                              onSelect: () => chats.change(chat().id, { pinned: !chat().pinned }),
                            },
                            {
                              id: "rename",
                              label: "Rename",
                              icon: editIcon,
                              onSelect: () => void leaveFor(props.onRename, chat().id),
                            },
                            {
                              id: "delete",
                              label: "Delete",
                              icon: deleteIcon,
                              onSelect: () => void leaveFor(props.onRemove, chat().id),
                            },
                          ]}
                        />
                      </Sidebar.ItemActions>
                    </Sidebar.MenuItem>
                  )}
                </For>
              </Sidebar.Menu>
            </Sidebar.Group>
          )}
        </For>
      </Sidebar.Content>
      <Sidebar.Footer>
        <Sidebar.Menu>
          <Sidebar.MenuItem>
            <Sidebar.MenuButton
              icon={<Icon icon={isDark() ? sunIcon : moonIcon} decorative />}
              onClick={() => setMode(isDark() ? "light" : "dark")}
            >
              {isDark() ? "Use light mode" : "Use dark mode"}
            </Sidebar.MenuButton>
          </Sidebar.MenuItem>
        </Sidebar.Menu>
      </Sidebar.Footer>
    </Sidebar.Root>
  );
}
