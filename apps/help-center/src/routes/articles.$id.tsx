import "@culmen/css/code-block.css";
import "@culmen/css/heading.css";
import "@culmen/css/markdown.css";
import "@culmen/css/stack.css";
import "@culmen/css/text.css";
import { Heading } from "@culmen/react/heading";
import { Markdown } from "@culmen/react/markdown";
import { Stack } from "@culmen/react/stack";
import { Text } from "@culmen/react/text";
import { createFileRoute, notFound } from "@tanstack/react-router";
import { readArticle } from "../help/articles.functions.ts";
import { PageLink } from "../links.tsx";

const day = new Intl.DateTimeFormat("en-US", { dateStyle: "long", timeZone: "UTC" });

export const Route = createFileRoute("/articles/$id")({
  loader: async ({ params: { id } }) => {
    const article = await readArticle({ data: id });
    if (!article) throw notFound();
    return article;
  },
  head: ({ loaderData }) => ({
    meta: [{ title: `${loaderData?.title ?? "Page not found"} · Help center` }],
  }),
  component: ArticlePage,
});

function ArticlePage() {
  const { title, topic, updatedAt, body, related } = Route.useLoaderData();
  return (
    <Stack gap="6">
      <Stack gap="2">
        <Heading level={1} size="xl">
          {title}
        </Heading>
        <Text tone="muted">
          {topic}, updated on <time dateTime={updatedAt}>{day.format(new Date(updatedAt))}</time>
        </Text>
      </Stack>
      <Markdown>{body}</Markdown>
      {related.length > 0 && (
        <Stack as="section" gap="2" aria-labelledby="related">
          <Heading id="related" level={2} size="md">
            More about {topic.toLowerCase()}
          </Heading>
          <ul className="related">
            {related.map((other) => (
              <li key={other.id}>
                <PageLink to="/articles/$id" params={{ id: other.id }}>
                  {other.title}
                </PageLink>
              </li>
            ))}
          </ul>
        </Stack>
      )}
    </Stack>
  );
}
