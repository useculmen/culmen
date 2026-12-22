import { Content, Description, Footer, Header, Root, Title, WholeCard } from "./card.tsx";

export const Card = Object.assign(WholeCard, {
  Root,
  Header,
  Title,
  Description,
  Content,
  Footer,
});
export type * from "./types.ts";
