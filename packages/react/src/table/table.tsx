"use client";

import { classes } from "../classes.ts";
import type {
  TableCaptionProps,
  TableCellProps,
  TableHeaderProps,
  TableProps,
  TableRootProps,
  TableRowProps,
  TableSectionProps,
} from "./types.ts";

export function Root({
  density = "comfortable",
  stickyHeader = false,
  className,
  ...rest
}: TableRootProps) {
  return (
    <table
      {...rest}
      className={classes("culmen-table", className)}
      data-density={density}
      data-sticky-header={stickyHeader ? "" : undefined}
    />
  );
}

export function Caption({ className, ...rest }: TableCaptionProps) {
  return <caption {...rest} className={classes("culmen-table__caption", className)} />;
}

export function Head({ className, ...rest }: TableSectionProps) {
  return <thead {...rest} className={classes("culmen-table__head", className)} />;
}

export function Body({ className, ...rest }: TableSectionProps) {
  return <tbody {...rest} className={classes("culmen-table__body", className)} />;
}

export function Foot({ className, ...rest }: TableSectionProps) {
  return <tfoot {...rest} className={classes("culmen-table__foot", className)} />;
}

export function Row({ className, selected = false, ...rest }: TableRowProps) {
  return (
    <tr
      {...rest}
      className={classes("culmen-table__row", className)}
      data-selected={selected ? "" : undefined}
    />
  );
}

export function Header({ className, align, scope = "col", ...rest }: TableHeaderProps) {
  return (
    <th
      {...rest}
      scope={scope}
      className={classes("culmen-table__header", className)}
      data-align={align === "end" ? "end" : undefined}
    />
  );
}

export function Cell({ className, align, ...rest }: TableCellProps) {
  return (
    <td
      {...rest}
      className={classes("culmen-table__cell", className)}
      data-align={align === "end" ? "end" : undefined}
    />
  );
}

export function WholeTable({ caption, columns, rows, ...rest }: TableProps) {
  return (
    <Root {...rest}>
      <Caption>{caption}</Caption>
      <Head>
        <Row>
          {columns.map(({ key, header, align }) => (
            <Header key={key} align={align}>
              {header}
            </Header>
          ))}
        </Row>
      </Head>
      <Body>
        {rows.map((row, index) => (
          <Row key={index}>
            {columns.map(({ key, align }) => (
              <Cell key={key} align={align}>
                {String(row[key] ?? "")}
              </Cell>
            ))}
          </Row>
        ))}
      </Body>
    </Root>
  );
}
