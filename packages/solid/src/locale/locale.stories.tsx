import "@culmen/css/button.css";
import "@culmen/css/message-actions.css";
import "@culmen/css/pagination.css";
import type { Meta, StoryObj } from "storybook-solidjs-vite";
import { MessageActions } from "../message-actions/message-actions.tsx";
import { Pagination } from "../pagination/pagination.tsx";
import { LocaleProvider } from "./locale.tsx";
import { withIcons } from "../story-support/icons.tsx";

const german = {
  "messageActions.copy": "Kopieren",
  "messageActions.copied": "Kopiert",
  "messageActions.retry": "Erneut versuchen",
  "messageActions.like": "Hilfreich",
  "messageActions.dislike": "Nicht hilfreich",
  "pagination.label": "Seitennavigation",
  "pagination.page": "Seite {page}",
  "pagination.previous": "Zurück",
  "pagination.next": "Weiter",
};

const meta = {
  title: "Foundations/LocaleProvider",
  decorators: [withIcons],
  component: LocaleProvider,
  args: { locale: "de-DE", messages: german, children: undefined },
  render: (args) => (
    <LocaleProvider {...args}>
      <div style={{ display: "grid", gap: "1rem", "justify-items": "start" }}>
        <MessageActions
          aria-label="Antwort"
          copyText="Hallo"
          visibility="always"
          onRetry={() => {}}
          onFeedback={() => {}}
        />
        <Pagination.Root pageCount={5} defaultPage={2}>
          <Pagination.List />
        </Pagination.Root>
      </div>
    </LocaleProvider>
  ),
} satisfies Meta<typeof LocaleProvider>;

export default meta;

type Story = StoryObj<typeof meta>;

export const German: Story = {};

export const English: Story = { args: { locale: "en-US", messages: {} } };
