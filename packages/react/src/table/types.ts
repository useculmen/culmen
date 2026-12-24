import type { DataRow, SpecProps } from "@culmen/core";
import type spec from "@culmen/core/specs/table";
import type { ComponentPropsWithRef, ReactNode } from "react";

type TableSpecProps = SpecProps<typeof spec>;

export type TableDensity = NonNullable<TableSpecProps["density"]>;
export type TableAlign = "start" | "end";

export interface TableRootProps
  extends TableSpecProps, Omit<ComponentPropsWithRef<"table">, keyof TableSpecProps> {}

export type TableCaptionProps = ComponentPropsWithRef<"caption">;

export type TableSectionProps = ComponentPropsWithRef<"tbody">;

export interface TableRowProps extends ComponentPropsWithRef<"tr"> {
  selected?: boolean | undefined;
}

export interface TableHeaderProps extends Omit<ComponentPropsWithRef<"th">, "align"> {
  align?: TableAlign | undefined;
}

export interface TableCellProps extends Omit<ComponentPropsWithRef<"td">, "align"> {
  align?: TableAlign | undefined;
}

export interface TableColumn {
  key: string;
  header: string;
  align?: TableAlign;
}

export interface TableProps extends Omit<TableRootProps, "children"> {
  caption: ReactNode;
  columns: readonly TableColumn[];
  rows: readonly DataRow[];
}
