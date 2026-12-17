"use client";
import "@/features/shared/library.css";
import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Button, Tooltip } from "antd";
import { ReadFilled } from "@ant-design/icons";
import { useQueryScope } from "@/providers/QueryProvider";
import { useAppStore } from "@/providers/StoreProvider";
import { queryKeys } from "@/lib/query/query-keys";
import { useSearch, useTablePage } from "@/features/shared/use-search";
import {
  ErrorState,
  FormModal,
  LoadingState,
  ManagementTable,
  SearchInput,
} from "@/components/shared/ui";
import { TablePagination } from "@/components/shared/table-pagination";
import { LoanSummary } from "@/components/shared/loan-details";
import { catalogApi } from "@/services/catalog/catalog.api";
import { getErrorMessage } from "@/lib/http/http-error";
import { useLiveCatalog } from "./hooks/useLiveCatalog";
function date(value: string, time = false) {
  return new Intl.DateTimeFormat(
    undefined,
    time
      ? { dateStyle: "medium", timeStyle: "short" }
      : { dateStyle: "medium" },
  ).format(new Date(value));
}
export function LiveCatalogPage() {
  const scope = useQueryScope();
  const tab = useAppStore((state) => state.catalogTab);
  const setTab = useAppStore((state) => state.setCatalogTab);
  const { search, setSearch, term } = useSearch();
  const page = useTablePage(`${tab}:${term}`);
  const query = useLiveCatalog(tab, term, page.page, page.pageSize);
  const [selected, setSelected] = useState<number | null>(null);
  return (
    <section
      className="catalog-page live-admin-catalog"
      aria-label="Administrator catalog"
    >
      <h1 className="sr-only">Catalog</h1>
      <div className="catalog-toolbar">
        <div className="catalog-tabs" role="group" aria-label="Catalog lists">
          {(["borrowed", "overdue"] as const).map((value) => (
            <Button
              key={value}
              aria-pressed={tab === value}
              type={tab === value ? "primary" : "default"}
              onClick={() => {
                setSelected(null);
                setTab(value);
              }}
            >
              {value === "borrowed" ? "Borrowed Books" : "Overdue Borrowers"}
            </Button>
          ))}
        </div>
        <SearchInput
          value={search}
          onChange={setSearch}
          placeholder="Search by ID"
        />
      </div>
      {query.isPending ? (
        <LoadingState />
      ) : query.isError ? (
        <ErrorState
          message={getErrorMessage(query.error)}
          retry={() => void query.refetch()}
        />
      ) : (
        <ManagementTable
          headers={[
            "ID",
            "User ID",
            "Amount",
            "Due Date",
            "Date & Time",
            "Action",
          ]}
          empty={!query.data?.items.length}
          emptyMessage={
            tab === "overdue"
              ? "No overdue borrowing records found."
              : "No borrowing records found."
          }
        >
          {query.data?.items.map((loan) => (
            <tr key={loan.id}>
              <td title={loan.borrowing_number}>{loan.id}</td>
              <td>{loan.member_id}</td>
              <td>{loan.total_books} Books</td>
              <td>{date(loan.due_at)}</td>
              <td>{date(loan.borrowed_at, true)}</td>
              <td>
                <Tooltip title="View details">
                  <button
                    className="row-action view"
                    aria-label={`View borrowing ${loan.id}`}
                    onClick={() => setSelected(loan.id)}
                  >
                    <ReadFilled aria-hidden="true" />
                  </button>
                </Tooltip>
              </td>
            </tr>
          ))}
        </ManagementTable>
      )}
      {query.data && (
        <TablePagination
          {...page}
          total={query.data.total}
          busy={query.isFetching}
        />
      )}
      {selected !== null && (
        <AdminCatalogRecord
          key={`${scope.userId}:${selected}`}
          id={selected}
          onClose={() => setSelected(null)}
        />
      )}
    </section>
  );
}
function AdminCatalogRecord({
  id,
  onClose,
}: {
  id: number;
  onClose: () => void;
}) {
  const scope = useQueryScope();
  const query = useQuery({
    queryKey: queryKeys.catalog.detail(scope, id),
    queryFn: ({ signal }) => catalogApi.detail(id, signal),
    staleTime: 0,
    meta: { accountId: scope.userId, source: scope.source },
  });
  const loan = query.data;
  return (
    <FormModal
      open
      title="Borrowing details"
      width={850}
      onClose={onClose}
      className="admin-catalog-modal"
    >
      {query.isPending ? (
        <LoadingState />
      ) : query.isError ? (
        <ErrorState
          message={getErrorMessage(query.error)}
          retry={() => void query.refetch()}
        />
      ) : (
        loan && (
          <>
            <p className="admin-catalog-record-meta">
              {loan.borrowing_number} | {loan.member.name} | {loan.branch.name}
            </p>
            <div className="loan-details">
              <table>
                <thead>
                  <tr>
                    {["Book ID", "Name", "Type", "Language"].map((label) => (
                      <th key={label} scope="col">
                        {label}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {loan.items.map((item) => (
                    <tr key={item.id}>
                      <td>{item.book_copy.book.id}</td>
                      <td>{item.book_copy.book.name}</td>
                      <td>
                        {item.book_copy.book.category?.name ?? "Not available"}
                      </td>
                      <td>{item.book_copy.book.language}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
              {!loan.items.length && (
                <p className="loan-empty">No books in this record.</p>
              )}
            </div>
            <div className="loan-footer">
              <LoanSummary
                loan={{
                  id: loan.id,
                  dueDate: date(loan.due_at),
                  books: loan.items,
                }}
              />
              <Button type="primary" onClick={onClose}>
                CLOSE
              </Button>
            </div>
          </>
        )
      )}
      {(query.isPending || query.isError) && (
        <div className="single-footer">
          <Button type="primary" onClick={onClose}>
            CLOSE
          </Button>
        </div>
      )}
    </FormModal>
  );
}
