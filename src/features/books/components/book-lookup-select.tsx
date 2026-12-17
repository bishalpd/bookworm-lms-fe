"use client";
import { useState } from "react";
import { useInfiniteQuery, useQuery } from "@tanstack/react-query";
import { Button, Select } from "antd";
import { booksApi } from "@/services/books/books.api";
import { useSearch } from "@/features/shared/use-search";
import { useQueryScope } from "@/providers/QueryProvider";
import { getErrorMessage } from "@/lib/http/http-error";
export function BookLookupSelect({
  resource,
  value,
  onChange,
  ...props
}: {
  resource: "authors" | "categories";
  value?: number;
  onChange?: (value: number) => void;
}) {
  const scope = useQueryScope();
  const [open, setOpen] = useState(false);
  const { search, setSearch, term } = useSearch();
  const query = useInfiniteQuery({
    queryKey: ["book-options", scope, resource, term],
    initialPageParam: 1,
    queryFn: ({ pageParam, signal }) =>
      booksApi.lookup(resource, term, pageParam, signal),
    getNextPageParam: (page) =>
      page.page < page.total_pages ? page.page + 1 : undefined,
    enabled: open && scope.source === "live",
    meta: { accountId: scope.userId },
  });
  const selected = useQuery({
    queryKey: ["book-option", scope, resource, value],
    queryFn: ({ signal }) => booksApi.lookupDetail(resource, value!, signal),
    enabled: value !== undefined && scope.source === "live",
    meta: { accountId: scope.userId },
  });
  const rows = query.data?.pages.flatMap((page) => page.items) ?? [];
  const options = rows.map((row) => ({ value: row.id, label: row.name }));
  if (selected.data && !rows.some((row) => row.id === selected.data.id))
    options.unshift({ value: selected.data.id, label: selected.data.name });
  return (
    <Select
      {...props}
      value={value}
      onChange={onChange}
      placeholder={resource === "authors" ? "Author" : "Type"}
      showSearch={{
        filterOption: false,
        searchValue: search,
        onSearch: setSearch,
      }}
      onOpenChange={setOpen}
      loading={query.isFetching || selected.isFetching}
      options={options}
      status={query.isError || selected.isError ? "error" : undefined}
      notFoundContent={
        query.isError ? (
          <Button onClick={() => void query.refetch()}>
            {getErrorMessage(query.error)} Retry
          </Button>
        ) : query.isFetching ? (
          "Loading..."
        ) : (
          "No matching records"
        )
      }
      popupRender={(menu) => (
        <>
          {menu}
          {selected.isError && (
            <Button onClick={() => void selected.refetch()}>
              Retry selected record
            </Button>
          )}
          {query.hasNextPage && (
            <Button
              block
              disabled={query.isFetchingNextPage}
              onMouseDown={(event) => event.preventDefault()}
              onClick={() => void query.fetchNextPage()}
            >
              Load more
            </Button>
          )}
        </>
      )}
    />
  );
}
