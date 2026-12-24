import type { UrlCodec } from "@culmen/core/url-state";
import { createUrlState } from "@culmen/solid/url-state";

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

export const createRoute = () => {
  const [route, setRoute] = createUrlState("page", codec, { history: "push" });
  return {
    route,
    go: setRoute,
    linkTo: (to: Route) => ({
      href: `?page=${codec.serialize(to) ?? "orders"}`,
      onClick: (event: MouseEvent) => {
        if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey) return;
        event.preventDefault();
        setRoute(to);
      },
    }),
  };
};

export type RouteState = ReturnType<typeof createRoute>;
