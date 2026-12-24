import { createServerFn } from "@tanstack/react-start";
import { articles, findArticles, type Article } from "./articles.server.ts";
import { textOf } from "./text.ts";

const asCard = ({ id, title, topic, summary }: Article) => ({ id, title, topic, summary });

export type ArticleCard = ReturnType<typeof asCard>;

export const listArticles = createServerFn()
  .validator((query: string) => textOf(query).slice(0, 200))
  .handler(({ data }) => findArticles(data).map(asCard));

export const readArticle = createServerFn()
  .validator((id: string) => textOf(id))
  .handler(({ data }) => {
    const article = articles.find(({ id }) => id === data);
    if (!article) return null;
    const related = articles.filter(({ id, topic }) => id !== data && topic === article.topic);
    return { ...article, related: related.map(asCard) };
  });
