"use client";

import "@culmen/css/pagination.css";
import { useState } from "react";
import { Pagination } from "./index.ts";

export function Example() {
  const [page, setPage] = useState(1);
  return (
    <Pagination.Root pageCount={10} page={page} onPageChange={setPage}>
      <Pagination.List />
    </Pagination.Root>
  );
}
