import "@culmen/css/link.css";
import { Link, type LinkProps } from "@culmen/solid/link";
import { useContext } from "solid-js";
import { DeskContext } from "./context.ts";

export function OrderLink(props: Omit<LinkProps, "href" | "onClick"> & { id: string }) {
  const { linkTo } = useContext(DeskContext);
  return (
    <Link {...props} {...linkTo({ page: "order", id: props.id })}>
      {props.id}
    </Link>
  );
}
