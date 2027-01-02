import "@culmen/css/app-shell.css";
import "@culmen/css/command-palette.css";
import "@culmen/css/heading.css";
import "@culmen/css/inline-edit.css";
import "@culmen/css/toast.css";
import { urlText } from "@culmen/core/url-state";
import { AppShell } from "@culmen/solid/app-shell";
import { CommandPalette } from "@culmen/solid/command-palette";
import { Heading } from "@culmen/solid/heading";
import { InlineEdit } from "@culmen/solid/inline-edit";
import { Sidebar } from "@culmen/solid/sidebar";
import { ThemeProvider } from "@culmen/solid/theme";
import { toast, Toaster, undoAction } from "@culmen/solid/toast";
import { createUrlState } from "@culmen/solid/url-state";
import { createEffect, createMemo, createSignal, For, Show } from "solid-js";
import { Composer } from "./chats/composer.tsx";
import { ChatConversation } from "./chats/conversation.tsx";
import { ChatSidebar } from "./chats/sidebar.tsx";
import { ChatsContext, createChats } from "./chats/store.ts";
import type { AskModel } from "./models/models.ts";
import { askSampleModel } from "./models/sample-models.ts";

const newChat = "new";

function Chats(props: { ask: AskModel }) {
  const chats = createChats((request) => props.ask(request));
  const [openId, setOpenId] = createUrlState("chat", urlText(), { history: "push" });
  const [renaming, setRenaming] = createSignal<string | null>(null);
  const chat = createMemo(() => chats.find(openId()));
  const title = createMemo(() => chat()?.title ?? "New chat");
  let main!: HTMLElement;
  let prompt!: HTMLDivElement;
  let hasChosen = false;

  const promptField = () => prompt;
  const focusPrompt = () => prompt.focus();
  const open = (id: string | null) => {
    setRenaming(null);
    setOpenId(id);
  };
  const linkTo = (id: string | null) => ({
    href: id === null ? "?" : `?chat=${id}`,
    onClick: (event: MouseEvent) => {
      if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey) return;
      event.preventDefault();
      open(id);
      focusPrompt();
    },
  });
  const rename = (id: string) => {
    open(id);
    setRenaming(id);
    return () => main.querySelector<HTMLElement>("h1 input");
  };
  const remove = (id: string) => {
    const { title: removed } = chats.find(id)!;
    const wasOpen = openId() === id;
    const undo = chats.remove(id);
    if (wasOpen) open(null);
    focusPrompt();
    toast(`${removed} was deleted`, {
      action: undoAction({
        label: "Undo",
        onAction: () => {
          undo();
          if (wasOpen) open(id);
        },
      }),
    });
    return promptField;
  };

  createEffect(title, (text) => {
    document.title = `${text} · AI chat`;
  });

  return (
    <ChatsContext value={chats}>
      <AppShell.Root>
        <Sidebar.Provider>
          <ChatSidebar
            current={chat()?.id ?? null}
            linkTo={linkTo}
            onRename={rename}
            onRemove={remove}
          />
          <Sidebar.Inset
            id="main"
            tabindex="-1"
            class="chat"
            ref={(element: HTMLElement) => (main = element)}
          >
            <header class="bar">
              <Sidebar.Trigger />
              <Heading level={1} size="sm">
                <For each={chat() ? [chat()!] : []} keyed={({ id }) => id} fallback="New chat">
                  {(current) => (
                    <InlineEdit
                      label="chat title"
                      required
                      value={current().title}
                      editing={renaming() === current().id}
                      onEditingChange={(editing) => setRenaming(editing ? current().id : null)}
                      onValueChange={(value) => chats.change(current().id, { title: value })}
                    />
                  )}
                </For>
              </Heading>
            </header>
            <Show
              when={chat()}
              fallback={
                <div class="welcome">
                  <Heading level={2} size="xl">
                    What do you want to work on?
                  </Heading>
                </div>
              }
            >
              {(current) => <ChatConversation chat={current()} />}
            </Show>
            <div class="composer">
              <Composer chat={chat()} onCreate={open} fieldRef={(element) => (prompt = element)} />
            </div>
          </Sidebar.Inset>
        </Sidebar.Provider>
        <CommandPalette
          shortcut="mod+k"
          label="Go to a chat"
          items={[
            { value: newChat, label: "New chat" },
            {
              type: "group",
              label: "Chats",
              items: chats.all.map(({ id, title: label }) => ({ value: id, label })),
            },
          ]}
          onAction={(value) => {
            hasChosen = true;
            open(value === newChat ? null : value);
          }}
          finalFocus={() => {
            const next = hasChosen ? promptField() : undefined;
            hasChosen = false;
            return next;
          }}
        />
        <Toaster class="toaster" side="top" align="end" />
      </AppShell.Root>
    </ChatsContext>
  );
}

export function App(props: { ask?: AskModel }) {
  return (
    <ThemeProvider>
      <Chats ask={props.ask ?? askSampleModel} />
    </ThemeProvider>
  );
}
