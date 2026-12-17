"use client";
import { useRef, useState } from "react";
import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import { Alert, App, Button, Checkbox } from "antd";
import { ReadFilled, RollbackOutlined } from "@ant-design/icons";
import { MemberBrandedArea } from "@/components/layout/member-shell";
import {
  ErrorState,
  FormModal,
  LoadingState,
  ManagementTable,
  SearchInput,
} from "@/components/shared/ui";
import { TablePagination } from "@/components/shared/table-pagination";
import { LoanSummary } from "@/components/shared/loan-details";
import { useSearch, useTablePage } from "@/features/shared/use-search";
import { useQueryScope } from "@/providers/QueryProvider";
import { queryKeys } from "@/lib/query/query-keys";
import { memberCatalogApi } from "@/services/member/catalog.api";
import { getErrorMessage } from "@/lib/http/http-error";
import type { Borrowing } from "@/features/member/inventory/inventory.contracts";
import type { CatalogTab } from "./catalog.contracts";
import { useMemberCatalog } from "./use-member-catalog";
function date(value: string | null, withTime = false) {
  return value
    ? new Intl.DateTimeFormat(
        undefined,
        withTime
          ? { dateStyle: "medium", timeStyle: "short" }
          : { dateStyle: "medium" },
      ).format(new Date(value))
    : "Not available";
}
function returnedAt(loan: Borrowing) {
  return (
    loan.completed_at ??
    loan.items
      .flatMap((item) => (item.returned_at ? [item.returned_at] : []))
      .sort((a, b) => Date.parse(a) - Date.parse(b))
      .at(-1) ??
    null
  );
}
export function LiveMemberCatalog({ tab }: { tab: CatalogTab }) {
  const scope = useQueryScope();
  const { search, setSearch, term } = useSearch();
  const page = useTablePage(`${tab}:${term}`);
  const { query, mutation } = useMemberCatalog(
    tab,
    term,
    page.page,
    page.pageSize,
  );
  const [id, setId] = useState<number | null>(null);
  return (
    <section className="member-catalog catalog-page live-member-catalog">
      <h1 className="sr-only">Your Catalog</h1>
      <div className="catalog-toolbar">
        <nav className="catalog-tabs" aria-label="Your borrowing lists">
          {(["borrowed", "returned"] as const).map((value) => (
            <Link
              key={value}
              className={tab === value ? "member-tab active" : "member-tab"}
              href={`/member/catalog?tab=${value}`}
              aria-current={tab === value ? "page" : undefined}
            >
              {value === "borrowed" ? "Borrowed Books" : "Returned Books"}
            </Link>
          ))}
        </nav>
        <SearchInput
          value={search}
          onChange={setSearch}
          placeholder="Search by ID"
        />
      </div>
      <MemberBrandedArea>
        <div>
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
              emptyMessage={`No ${tab} books found.`}
            >
              {query.data?.items.map((loan) => (
                <tr key={loan.id}>
                  <td title={loan.borrowing_number}>{loan.id}</td>
                  <td>{loan.member_id}</td>
                  <td>
                    {tab === "borrowed"
                      ? loan.outstanding_books
                      : loan.returned_books}{" "}
                    Books
                  </td>
                  <td>
                    {date(loan.due_at)}
                    {tab === "borrowed" && loan.is_overdue && (
                      <span className="catalog-overdue">Overdue</span>
                    )}
                  </td>
                  <td>
                    {date(
                      tab === "borrowed" ? loan.borrowed_at : returnedAt(loan),
                      true,
                    )}
                  </td>
                  <td>
                    {tab === "borrowed" ? (
                      <Button
                        type="primary"
                        className="return-book-button"
                        icon={<RollbackOutlined aria-hidden="true" />}
                        aria-label={`Return borrowing ${loan.id}`}
                        onClick={() => setId(loan.id)}
                      >
                        Return
                      </Button>
                    ) : (
                      <button
                        className="row-action view"
                        aria-label={`View returned borrowing ${loan.id}`}
                        onClick={() => setId(loan.id)}
                      >
                        <ReadFilled aria-hidden="true" />
                      </button>
                    )}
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
        </div>
      </MemberBrandedArea>
      {id !== null && (
        <CatalogRecord
          key={`${scope.userId}:${id}`}
          id={id}
          tab={tab}
          mutation={mutation}
          onClose={() => setId(null)}
        />
      )}
    </section>
  );
}
function CatalogRecord({
  id,
  tab,
  mutation,
  onClose,
}: {
  id: number;
  tab: CatalogTab;
  mutation: ReturnType<typeof useMemberCatalog>["mutation"];
  onClose: () => void;
}) {
  const scope = useQueryScope();
  const { message } = App.useApp();
  const locked = useRef(false);
  const [selection, setSelection] = useState<number[] | null>(null);
  const [error, setError] = useState("");
  const detail = useQuery({
    queryKey: queryKeys.borrowings.detail(scope, id),
    queryFn: ({ signal }) => memberCatalogApi.detail(id, signal),
    staleTime: 0,
    meta: { accountId: scope.userId, source: scope.source },
  });
  const loan = detail.data;
  const items =
    loan?.items.filter((item) =>
      tab === "borrowed"
        ? item.status === "borrowed"
        : item.status === "returned",
    ) ?? [];
  const selected = selection ?? items.slice(0, 100).map((item) => item.id);
  const close = () => {
    if (!locked.current) onClose();
  };
  return (
    <FormModal
      open
      title={
        tab === "borrowed"
          ? "Return books confirmation"
          : "Returned books details"
      }
      width={850}
      onClose={close}
      busy={mutation.isPending}
      className="member-catalog-modal"
    >
      {detail.isPending ? (
        <LoadingState />
      ) : detail.isError ? (
        <ErrorState
          message={getErrorMessage(detail.error)}
          retry={() => void detail.refetch()}
        />
      ) : (
        loan && (
          <>
            <p className="catalog-record-meta">
              {loan.borrowing_number} ? {loan.branch.name}
            </p>
            {tab === "borrowed" && (
              <p className="catalog-record-meta">
                Select the books to return. All outstanding books are selected
                by default.
              </p>
            )}
            <div className="loan-details">
              <table>
                <thead>
                  <tr>
                    {[
                      ...(tab === "borrowed" ? ["Return"] : []),
                      "Book ID",
                      "Name",
                      "Type",
                      "Language",
                      ...(tab === "returned"
                        ? ["Returned at", "Received by"]
                        : []),
                    ].map((label) => (
                      <th key={label} scope="col">
                        {label}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {items.map((item) => (
                    <tr key={item.id}>
                      {tab === "borrowed" && (
                        <td>
                          <Checkbox
                            aria-label={`Return ${item.book_copy.book.name} (item ${item.id})`}
                            checked={selected.includes(item.id)}
                            disabled={
                              mutation.isPending ||
                              (!selected.includes(item.id) &&
                                selected.length >= 100)
                            }
                            onChange={() =>
                              setSelection(
                                selected.includes(item.id)
                                  ? selected.filter(
                                      (value) => value !== item.id,
                                    )
                                  : [...selected, item.id],
                              )
                            }
                          />
                        </td>
                      )}
                      <td>{item.book_copy.book.id}</td>
                      <td>
                        <strong>{item.book_copy.book.name}</strong>
                        <span className="catalog-copy-number">
                          {item.book_copy.accession_number}
                        </span>
                      </td>
                      <td>
                        {item.book_copy.book.category?.name ?? "Not available"}
                      </td>
                      <td>{item.book_copy.book.language}</td>
                      {tab === "returned" && (
                        <>
                          <td>{date(item.returned_at, true)}</td>
                          <td>{item.receiver?.name ?? "Not available"}</td>
                        </>
                      )}
                    </tr>
                  ))}
                </tbody>
              </table>
              {!items.length && (
                <p className="loan-empty">
                  {tab === "borrowed"
                    ? "All books in this record have already been returned."
                    : "No returned books in this record."}
                </p>
              )}
            </div>
            <div className="catalog-modal-summary">
              <LoanSummary
                loan={{ id: loan.id, dueDate: date(loan.due_at), books: items }}
              />
              {tab === "borrowed" && (
                <p aria-live="polite">
                  {selected.length} books selected for return
                </p>
              )}
            </div>
          </>
        )
      )}
      {error && <Alert type="error" title={error} showIcon />}
      <div className="modal-footer">
        <Button disabled={mutation.isPending} onClick={close}>
          {tab === "borrowed" ? "CANCEL" : "CLOSE"}
        </Button>
        {tab === "borrowed" && (
          <Button
            type="primary"
            loading={mutation.isPending}
            disabled={
              !loan || detail.isFetching || !selected.length || detail.isError
            }
            onClick={() => {
              if (locked.current || !selected.length) return;
              locked.current = true;
              setError("");
              mutation.mutate(
                { id, input: { item_ids: selected } },
                {
                  onSuccess: () => {
                    locked.current = false;
                    onClose();
                    void message.success("Books returned successfully");
                  },
                  onError: (error) => {
                    locked.current = false;
                    setError(getErrorMessage(error));
                  },
                },
              );
            }}
          >
            RETURN
          </Button>
        )}
      </div>
    </FormModal>
  );
}
