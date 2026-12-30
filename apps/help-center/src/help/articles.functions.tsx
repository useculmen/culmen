import { Markdown } from "@culmen/react/markdown";
import { createServerFn } from "@tanstack/react-start";
import { renderServerComponent } from "@tanstack/react-start/rsc";
import { articles, findArticles, type Article } from "./articles.server.ts";
import { textOf } from "./text.ts";

const asCard = ({ id, title, topic, summary }: Article) => ({ id, title, topic, summary });

export type ArticleCard = ReturnType<typeof asCard>;

export const listArticles = createServerFn()
  .validator((query: string) => textOf(query).slice(0, 200))
  .handler(({ data }) => findArticles(data).map(asCard));

export const readArticle = createServerFn()
  .validator((id: string) => textOf(id))
  .handler(async ({ data }) => {
    const article = articles.find(({ id }) => id === data);
    if (!article) return null;
    const related = articles.filter(({ id, topic }) => id !== data && topic === article.topic);
    const { title, topic, updatedAt, body } = article;
    return {
      title,
      topic,
      updatedAt,
      body: await renderServerComponent(<Markdown>{body}</Markdown>),
      related: related.map(asCard),
    };
  });
