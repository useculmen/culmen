import type { UrlCodec } from "@culmen/core/url-state";
import { createUrlState } from "@culmen/solid/url-state";
import { onSettled } from "solid-js";

export type Route =
  | { page: "orders" }
  | { page: "customers" }
  | { page: "order"; id: string }
  | { page: "customer"; id: string };

const codec: UrlCodec<Route> = {
  parse: (raw) => {
    const [page, id] = raw?.split("/") ?? [];
    if (page === "customers") return { page };
    if ((page === "order" || page === "customer") && id) return { page, id };
    return { page: "orders" };
  },
  serialize: (route) =>
    route.page === "orders" ? null : "id" in route ? `${route.page}/${route.id}` : route.page,
};

export const addressOf = (route: Route) => `?page=${codec.serialize(route) ?? "orders"}`;

const linkedPage = (event: MouseEvent) => {
  const isPlainClick =
    event.button === 0 && !event.metaKey && !event.ctrlKey && !event.shiftKey && !event.altKey;
  if (!isPlainClick || event.defaultPrevented) return null;
  const link = (event.target as Element).closest<HTMLAnchorElement>('a[href^="?page="]');
  return link && new URLSearchParams(link.search).get("page");
};

export const createRoute = () => {
  const [route, go] = createUrlState("page", codec, { history: "push" });
  const followLink = (event: MouseEvent) => {
    const page = linkedPage(event);
    if (!page) return;
    event.preventDefault();
    go(codec.parse(page));
  };
  onSettled(() => {
    document.addEventListener("click", followLink);
    return () => document.removeEventListener("click", followLink);
  });
  return { route, go };
};

export type RouteState = ReturnType<typeof createRoute>;
