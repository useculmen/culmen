import "@culmen/css/pagination.css";
import { describePagination, paginationFixture } from "@culmen/conformance/pagination";
import { mount } from "../story-support/mount.tsx";
import { Pagination } from "./index.ts";

describePagination(({ class: className, ...props }, container) =>
  mount(
    <Pagination.Root
      {...props}
      className={className}
      pageCount={paginationFixture.pageCount}
      getHref={paginationFixture.href}
    >
      <Pagination.List />
    </Pagination.Root>,
    container,
  ),
);
