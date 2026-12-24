import "@culmen/css/button.css";
import "@culmen/css/card.css";
import "@culmen/css/empty.css";
import "@culmen/css/heading.css";
import "@culmen/css/stack.css";
import "@culmen/css/text.css";
import "@culmen/css/text-field.css";
import { Button } from "@culmen/react/button";
import { Card } from "@culmen/react/card";
import { Empty } from "@culmen/react/empty";
import { Heading } from "@culmen/react/heading";
import { Stack } from "@culmen/react/stack";
import { Text } from "@culmen/react/text";
import { TextField } from "@culmen/react/text-field";
import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { listArticles } from "../help/articles.functions.ts";
import { textOf } from "../help/text.ts";
import { PageButton, PageLink } from "../links.tsx";

export const Route = createFileRoute("/")({
  validateSearch: ({ q }): { q?: string | undefined } => ({ q: textOf(q) || undefined }),
  loaderDeps: ({ search: { q = "" } }) => ({ q }),
  loader: ({ deps: { q } }) => listArticles({ data: q }),
  component: Articles,
});

function Articles() {
  const articles = Route.useLoaderData();
  const { q = "" } = Route.useSearch();
  const navigate = useNavigate();
  return (
    <Stack gap="6">
      <Heading level={1} size="xl">
        How can we help?
      </Heading>
      <form
        role="search"
        className="search"
        action="/"
        onSubmit={(event) => {
          event.preventDefault();
          const query = String(new FormData(event.currentTarget).get("q")).trim();
          void navigate({ to: "/", search: query ? { q: query } : {} });
        }}
      >
        <TextField key={q} label="Search the articles" name="q" type="search" defaultValue={q} />
        <Button type="submit">Search</Button>
      </form>
      <Text role="status" tone="muted">
        {q ? `${articles.length} found for “${q}”` : `${articles.length} articles`}
      </Text>
      {articles.length === 0 ? (
        <Empty
          title="No article matches"
          description="Try other words, or ask your question."
          actions={<PageButton to="/ask">Ask a question</PageButton>}
        />
      ) : (
        <ul className="articles">
          {articles.map(({ id, title, topic, summary }) => (
            <li key={id}>
              <Card
                headingLevel={2}
                title={
                  <PageLink to="/articles/$id" params={{ id }}>
                    {title}
                  </PageLink>
                }
                description={topic}
              >
                {summary}
              </Card>
            </li>
          ))}
        </ul>
      )}
    </Stack>
  );
}
