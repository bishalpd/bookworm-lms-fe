"use client";
import { useRef, useState } from "react";
import { Alert, App, Button, Checkbox, Empty } from "antd";
import { ReadFilled, ShoppingCartOutlined } from "@ant-design/icons";
import {
  DetailModal,
  ErrorState,
  LoadingState,
  PageHeader,
  SearchInput,
} from "@/components/shared/ui";
import { LoanModal } from "@/components/shared/loan-details";
import { TablePagination } from "@/components/shared/table-pagination";
import { useSearch, useTablePage } from "@/features/shared/use-search";
import { HttpError, getErrorMessage } from "@/lib/http/http-error";
import type { InventoryBook } from "@/services/member/inventory.api";
import type { Borrowing } from "./inventory.contracts";
import {
  InventoryFilterSelect,
  type FilterOption,
} from "./inventory-filter-select";
import { useMemberInventory } from "./use-member-inventory";
export function LiveMemberInventory() {
  const { search, setSearch, term } = useSearch();
  const [branch, setBranch] = useState<FilterOption>();
  const [category, setCategory] = useState<FilterOption>();
  const [selected, setSelected] = useState<InventoryBook[]>([]);
  const [open, setOpen] = useState(false);
  const [error, setError] = useState("");
  const [receipt, setReceipt] = useState<Borrowing | null>(null);
  const locked = useRef(false);
  const { message } = App.useApp();
  const page = useTablePage(
    JSON.stringify([branch?.value, category?.value, term]),
  );
  const { query, mutation } = useMemberInventory({
    branchId: branch?.value,
    categoryId: category?.value,
    search: term,
    page: page.page,
    pageSize: page.pageSize,
  });
  const close = () => {
    if (!locked.current) {
      setOpen(false);
      setError("");
    }
  };
  const remove = (id: number) =>
    setSelected((rows) => rows.filter((row) => row.id !== id));
  const showCart = () => {
    setError("");
    setOpen(true);
  };
  const confirm = () => {
    if (locked.current || !branch || !selected.length) return;
    locked.current = true;
    setError("");
    mutation.mutate(
      { branch_id: branch.value, book_ids: selected.map((book) => book.id) },
      {
        onSuccess: (result) => {
          locked.current = false;
          setSelected([]);
          setOpen(false);
          setReceipt(result);
          void message.success("Books acquired successfully");
        },
        onError: (error) => {
          locked.current = false;
          setError(getErrorMessage(error));
          if (
            error instanceof HttpError &&
            [409, 404, 400].includes(error.status)
          )
            void query.refetch();
        },
      },
    );
  };
  return (
    <section className="member-borrow-page">
      <PageHeader title="Member Book Borrow Form">
        <Button
          type="primary"
          icon={<ShoppingCartOutlined aria-hidden="true" />}
          onClick={showCart}
          disabled={!selected.length || mutation.isPending}
        >
          Acquire List ({selected.length})
        </Button>
      </PageHeader>
      <section
        className="member-borrow-panel"
        aria-labelledby="available-books-heading"
      >
        <header>
          <h2 id="available-books-heading">
            <ReadFilled aria-hidden="true" /> Available Books
          </h2>
          <p>Browse and borrow books from your preferred library branch.</p>
        </header>
        <div className="member-borrow-filters">
          <div>
            <label>Library Branch</label>
            <InventoryFilterSelect
              resource="branches"
              value={branch}
              disabled={mutation.isPending}
              onChange={(next) => {
                if (next?.value !== branch?.value) {
                  setSelected([]);
                  setError("");
                }
                setBranch(next);
              }}
            />
          </div>
          <div>
            <label className="sr-only">Search books or authors</label>
            <SearchInput
              value={search}
              onChange={setSearch}
              placeholder="Search books or authors..."
            />
          </div>
          <div>
            <label className="sr-only">Categories</label>
            <InventoryFilterSelect
              resource="categories"
              value={category}
              onChange={setCategory}
              disabled={mutation.isPending}
            />
          </div>
        </div>
        {!!selected.length && (
          <p className="member-branch-notice">
            Changing libraries clears your acquire list.
          </p>
        )}
        {!branch ? (
          <Empty description="Choose a library branch to browse books." />
        ) : query.isPending ? (
          <LoadingState />
        ) : query.isError ? (
          <ErrorState
            message={getErrorMessage(query.error)}
            retry={() => void query.refetch()}
          />
        ) : (
          <>
            <div className="member-borrow-table-wrap">
              <table className="member-borrow-table">
                <thead>
                  <tr>
                    <th scope="col">Book name</th>
                    <th scope="col">Category</th>
                    <th scope="col">Available</th>
                    <th scope="col">Add to Cart</th>
                  </tr>
                </thead>
                <tbody>
                  {query.data?.items.map((book) => {
                    const checked = selected.some((row) => row.id === book.id);
                    const available =
                      book.is_available && book.available_quantity > 0;
                    return (
                      <tr key={book.id}>
                        <td>
                          <strong>{book.name}</strong>
                          <span>{book.author.name}</span>
                        </td>
                        <td>{book.category.name}</td>
                        <td>
                          <span
                            className={
                              available
                                ? "copy-count available"
                                : "copy-count unavailable"
                            }
                          >
                            {book.available_quantity}
                          </span>
                          <span className="sr-only">
                            {" "}
                            {available ? "copies available" : "unavailable"}
                          </span>
                        </td>
                        <td>
                          <Checkbox
                            aria-label={`Add ${book.name} (${book.id}) to cart`}
                            checked={checked}
                            disabled={
                              mutation.isPending ||
                              (!available && !checked) ||
                              (!checked && selected.length >= 100)
                            }
                            onChange={() =>
                              checked
                                ? remove(book.id)
                                : setSelected((rows) =>
                                    rows.some((row) => row.id === book.id)
                                      ? rows
                                      : [...rows, book],
                                  )
                            }
                          />
                        </td>
                      </tr>
                    );
                  })}
                  {!query.data?.items.length && (
                    <tr>
                      <td colSpan={4}>
                        <Empty description="No books found." />
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
            {query.data && (
              <TablePagination
                {...page}
                total={query.data.total}
                busy={query.isFetching}
              />
            )}
          </>
        )}
        <footer className="member-borrow-footer">
          <strong aria-live="polite">
            {selected.length} {selected.length === 1 ? "book" : "books"}{" "}
            selected
          </strong>
          <Button
            type="primary"
            onClick={showCart}
            disabled={!branch || !selected.length || mutation.isPending}
          >
            ACQUIRE
          </Button>
        </footer>
      </section>
      <LoanModal
        open={open}
        title="Acquire books confirmation"
        books={selected.map((book) => ({
          id: book.id,
          name: book.name,
          type: book.category.name,
          language: book.language,
        }))}
        id="Assigned on confirmation"
        dueDate="Assigned on confirmation"
        onClose={close}
        onRemove={remove}
        busy={mutation.isPending}
      >
        <p>Library: {branch?.label}</p>
        {error && <Alert type="error" title={error} showIcon />}
        <Button disabled={mutation.isPending} onClick={close}>
          CANCEL
        </Button>
        <Button
          type="primary"
          loading={mutation.isPending}
          disabled={!selected.length}
          onClick={confirm}
        >
          CONFIRM
        </Button>
      </LoanModal>
      <DetailModal
        open={receipt !== null}
        title="Books acquired"
        onClose={() => setReceipt(null)}
      >
        {receipt && (
          <dl className="member-acquire-receipt">
            <dt>Borrowing ID</dt>
            <dd>{receipt.borrowing_number}</dd>
            <dt>Library</dt>
            <dd>{receipt.branch.name}</dd>
            <dt>Total Books</dt>
            <dd>{receipt.total_books}</dd>
            <dt>Due Date</dt>
            <dd>
              {new Intl.DateTimeFormat(undefined, {
                dateStyle: "medium",
                timeStyle: "short",
              }).format(new Date(receipt.due_at))}
            </dd>
          </dl>
        )}
      </DetailModal>
    </section>
  );
}
