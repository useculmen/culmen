import "@culmen/css/code-block.css";
import "@culmen/css/heading.css";
import "@culmen/css/markdown.css";
import "@culmen/css/page-header.css";
import "@culmen/css/stack.css";
import "@culmen/css/time.css";
import { Heading } from "@culmen/react/heading";
import { Markdown } from "@culmen/react/markdown";
import { PageHeader } from "@culmen/react/page-header";
import { Stack } from "@culmen/react/stack";
import { Time } from "@culmen/react/time";
import { createFileRoute, notFound } from "@tanstack/react-router";
import { readArticle } from "../help/articles.functions.ts";
import { PageLink } from "../links.tsx";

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
      <PageHeader
        title={title}
        description={
          <>
            {topic}, updated on <Time value={updatedAt} format="date-long" timeZone="UTC" />
          </>
        }
      />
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
