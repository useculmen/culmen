import { For, merge, omit } from "solid-js";
import type { JSX } from "@solidjs/web";
import type { DataRow, SpecProps } from "@culmen/core";
import type spec from "@culmen/core/specs/table";

type TableSpecProps = SpecProps<typeof spec>;

export type TableDensity = NonNullable<TableSpecProps["density"]>;
export type TableAlign = "start" | "end";

export interface TableRootProps
  extends TableSpecProps, Omit<JSX.HTMLAttributes<HTMLTableElement>, keyof TableSpecProps> {}
export type TableCaptionProps = JSX.HTMLAttributes<HTMLTableCaptionElement>;
export type TableSectionProps = JSX.HTMLAttributes<HTMLTableSectionElement>;
export interface TableRowProps extends JSX.HTMLAttributes<HTMLTableRowElement> {
  selected?: boolean;
}
export interface TableHeaderProps extends Omit<
  JSX.ThHTMLAttributes<HTMLTableCellElement>,
  "align"
> {
  align?: TableAlign;
}
export interface TableCellProps extends Omit<JSX.TdHTMLAttributes<HTMLTableCellElement>, "align"> {
  align?: TableAlign;
}

function Root(props: TableRootProps) {
  const merged = merge({ density: "comfortable", stickyHeader: false } as const, props);
  const rest = omit(merged, "density", "stickyHeader", "class");
  return (
    <table
      {...rest}
      class={["culmen-table", merged.class]}
      data-density={merged.density}
      data-sticky-header={merged.stickyHeader ? "" : undefined}
    />
  );
}

function Caption(props: TableCaptionProps) {
  const rest = omit(props, "class");
  return <caption {...rest} class={["culmen-table__caption", props.class]} />;
}

function Head(props: TableSectionProps) {
  const rest = omit(props, "class");
  return <thead {...rest} class={["culmen-table__head", props.class]} />;
}

function Body(props: TableSectionProps) {
  const rest = omit(props, "class");
  return <tbody {...rest} class={["culmen-table__body", props.class]} />;
}

function Foot(props: TableSectionProps) {
  const rest = omit(props, "class");
  return <tfoot {...rest} class={["culmen-table__foot", props.class]} />;
}

function Row(props: TableRowProps) {
  const rest = omit(props, "class", "selected");
  return (
    <tr
      {...rest}
      class={["culmen-table__row", props.class]}
      data-selected={props.selected ? "" : undefined}
    />
  );
}

function Header(props: TableHeaderProps) {
  const merged = merge({ scope: "col" } as const, props);
  const rest = omit(merged, "class", "align");
  return (
    <th
      {...rest}
      class={["culmen-table__header", merged.class]}
      data-align={merged.align === "end" ? "end" : undefined}
    />
  );
}

function Cell(props: TableCellProps) {
  const rest = omit(props, "class", "align");
  return (
    <td
      {...rest}
      class={["culmen-table__cell", props.class]}
      data-align={props.align === "end" ? "end" : undefined}
    />
  );
}

export interface TableColumn {
  key: string;
  header: string;
  align?: TableAlign;
}

export interface TableProps extends Omit<TableRootProps, "children"> {
  caption: JSX.Element;
  columns: readonly TableColumn[];
  rows: readonly DataRow[];
}

function WholeTable(props: TableProps) {
  const rest = omit(props, "caption", "columns", "rows");
  return (
    <Root {...rest}>
      <Caption>{props.caption}</Caption>
      <Head>
        <Row>
          <For each={props.columns} keyed={({ key }) => key}>
            {(column) => <Header align={column().align ?? "start"}>{column().header}</Header>}
          </For>
        </Row>
      </Head>
      <Body>
        <For each={props.rows} keyed={false}>
          {(row) => (
            <Row>
              <For each={props.columns} keyed={({ key }) => key}>
                {(column) => (
                  <Cell align={column().align ?? "start"}>{String(row()[column().key] ?? "")}</Cell>
                )}
              </For>
            </Row>
          )}
        </For>
      </Body>
    </Root>
  );
}

const parts = { Root, Caption, Head, Body, Foot, Row, Header, Cell };

export const Table = Object.assign(WholeTable, parts);
