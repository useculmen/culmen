import { Body, Caption, Cell, Foot, Head, Header, Root, Row, WholeTable } from "./table.tsx";

export const Table = Object.assign(WholeTable, {
  Root,
  Caption,
  Head,
  Body,
  Foot,
  Row,
  Header,
  Cell,
});
export type * from "./types.ts";
