"use client";
import { useState } from "react";
import { useInfiniteQuery } from "@tanstack/react-query";
import { Button, Select } from "antd";
import { useSearch } from "@/features/shared/use-search";
import { useQueryScope } from "@/providers/QueryProvider";
import { memberInventoryApi } from "@/services/member/inventory.api";
import { getErrorMessage } from "@/lib/http/http-error";
export interface FilterOption {
  value: number;
  label: string;
}
export function InventoryFilterSelect({
  resource,
  value,
  onChange,
  disabled = false,
}: {
  resource: "branches" | "categories";
  value?: FilterOption;
  onChange: (option?: FilterOption) => void;
  disabled?: boolean;
}) {
  const scope = useQueryScope();
  const [open, setOpen] = useState(false);
  const { search, setSearch, term } = useSearch();
  const query = useInfiniteQuery({
    queryKey: ["member-inventory-options", scope, resource, term],
    initialPageParam: 1,
    queryFn: ({ pageParam, signal }) =>
      memberInventoryApi.options(resource, term, pageParam, signal),
    getNextPageParam: (page) =>
      page.page < page.total_pages ? page.page + 1 : undefined,
    enabled: open && scope.userId !== null && scope.source === "live",
    meta: { accountId: scope.userId },
  });
  const options =
    query.data?.pages.flatMap((page) =>
      page.items.map((row) => ({ value: row.id, label: row.name })),
    ) ?? [];
  if (value && !options.some((option) => option.value === value.value))
    options.unshift(value);
  const label = resource === "branches" ? "Library Branch" : "Categories";
  return (
    <Select
      aria-label={label}
      placeholder={
        resource === "branches" ? "Select a library" : "All categories"
      }
      labelInValue
      value={value}
      onChange={(option) => {
        onChange(
          option
            ? { value: option.value, label: String(option.label) }
            : undefined,
        );
        setSearch("");
      }}
      allowClear
      disabled={disabled}
      options={options}
      onOpenChange={setOpen}
      showSearch={{
        filterOption: false,
        searchValue: search,
        onSearch: setSearch,
      }}
      loading={query.isFetching}
      notFoundContent={query.isFetching ? "Loading..." : "No matching records"}
      popupRender={(menu) => (
        <>
          {menu}
          {query.isError && (
            <div role="alert">
              {getErrorMessage(query.error)}{" "}
              <Button onClick={() => void query.refetch()}>Retry</Button>
            </div>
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
