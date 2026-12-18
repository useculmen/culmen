import "@culmen/css/pagination.css";
import { describePagination, paginationFixture } from "@culmen/conformance/pagination";
import { render } from "@solidjs/web";
import { flush } from "solid-js";
import { Pagination } from "./pagination.tsx";

describePagination((props, container) => {
  const dispose = render(
    () => (
      <Pagination.Root
        {...props}
        pageCount={paginationFixture.pageCount}
        getHref={paginationFixture.href}
      >
        <Pagination.List />
      </Pagination.Root>
    ),
    container,
  );
  flush();
  return dispose;
});
