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
  const [route, go, linkTo] = createUrlState("page", codec, { history: "push" });
  return { route, go, linkTo };
};

export type RouteState = ReturnType<typeof createRoute>;
