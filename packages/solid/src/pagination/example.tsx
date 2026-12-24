import "@culmen/css/pagination.css";
import { createSignal } from "solid-js";
import { Pagination } from "./pagination.tsx";

export function Example() {
  const [page, setPage] = createSignal(1);
  return (
    <Pagination.Root pageCount={10} page={page()} onPageChange={setPage}>
      <Pagination.List />
    </Pagination.Root>
  );
}
