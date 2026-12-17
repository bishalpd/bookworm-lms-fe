"use client";
import { LiveMemberInventory } from "./inventory/live-member-inventory";
import { useSearch } from "@/features/shared/use-search";
import { useRef, useState } from "react";
import { Alert, App, Button, Checkbox } from "antd";
import { ShoppingFilled } from "@ant-design/icons";
import { MemberBrandedArea } from "@/components/layout/member-shell";
import {
  ErrorState,
  LoadingState,
  ManagementTable,
  PageHeader,
  SearchInput,
} from "@/components/shared/ui";
import { LoanModal } from "@/components/shared/loan-details";
import { useAppStore } from "@/providers/StoreProvider";
import { useQueryScope } from "@/providers/QueryProvider";
import { getErrorMessage } from "@/lib/http/http-error";
import { previewDueDate } from "@/mocks/member-library";
import {
  useMemberLibrary,
  useMemberLibraryMutation,
} from "./hooks/useMemberLibrary";
export function MemberInventory() {
  const scope = useQueryScope();
  return scope.source === "live" ? (
    <LiveMemberInventory key={scope.userId} />
  ) : (
    <MockMemberInventory />
  );
}
function MockMemberInventory() {
  const { search, setSearch, term } = useSearch();
  const [open, setOpen] = useState(false);
  const [error, setError] = useState("");
  const locked = useRef(false);
  const query = useMemberLibrary();
  const mutation = useMemberLibraryMutation("acquire");
  const scope = useQueryScope();
  const { message } = App.useApp();
  const cart = useAppStore((state) => state.memberCart);
  const toggle = useAppStore((state) => state.toggleCart);
  const remove = useAppStore((state) => state.removeCartItem);
  const clear = useAppStore((state) => state.clearCart);
  const ids = cart.userId === scope.userId ? cart.ids : [];
  const books = (query.data?.inventory ?? []).filter((book) =>
    ids.includes(book.id),
  );
  const rows = (query.data?.inventory ?? []).filter((book) =>
    [book.id, book.type].some((value) =>
      String(value).toLowerCase().includes(term.trim().toLowerCase()),
    ),
  );
  const close = () => {
    if (!locked.current) {
      setOpen(false);
      setError("");
    }
  };
  return (
    <section className="member-inventory">
      <PageHeader title="Library Lane Books">
        <Button
          type="primary"
          aria-label="Acquire"
          icon={<ShoppingFilled aria-hidden="true" />}
          disabled={!ids.length || mutation.isPending}
          onClick={() => {
            setOpen(true);
            setError("");
          }}
        >
          Acquire
        </Button>
        <SearchInput
          value={search}
          onChange={setSearch}
          placeholder="Search by ID or Type"
        />
      </PageHeader>
      <MemberBrandedArea>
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
              "Name",
              "Type",
              "Language",
              "Availability",
              "Add to Cart",
            ]}
            empty={!rows.length}
            emptyMessage="No books found."
          >
            {rows.map((book) => (
              <tr key={book.id}>
                <td>{book.id}</td>
                <td>{book.name}</td>
                <td>{book.type}</td>
                <td>{book.language}</td>
                <td>{book.availability}</td>
                <td>
                  {book.availability === "Available" ? (
                    <Checkbox
                      aria-label={`Add ${book.name} (${book.id}) to cart`}
                      checked={ids.includes(book.id)}
                      disabled={mutation.isPending}
                      onChange={() => {
                        if (scope.userId !== null)
                          toggle(scope.userId, book.id);
                      }}
                    />
                  ) : (
                    <span className="sr-only">Unavailable for acquisition</span>
                  )}
                </td>
              </tr>
            ))}
          </ManagementTable>
        )}
      </MemberBrandedArea>
      <LoanModal
        open={open}
        title="Acquire books confirmation"
        books={books}
        id="—"
        dueDate={previewDueDate}
        onClose={close}
        onRemove={remove}
        busy={mutation.isPending}
      >
        {error && <Alert type="error" title={error} />}
        <Button disabled={mutation.isPending} onClick={close}>
          CANCEL
        </Button>
        <Button
          type="primary"
          disabled={!books.length}
          loading={mutation.isPending}
          onClick={() => {
            if (locked.current || !books.length) return;
            locked.current = true;
            mutation.mutate(
              { ids },
              {
                onSuccess: () => {
                  locked.current = false;
                  clear();
                  close();
                  void message.success("Books acquired in mock preview");
                  mutation.reset();
                },
                onError: (error) => {
                  locked.current = false;
                  setError(getErrorMessage(error));
                  mutation.reset();
                },
              },
            );
          }}
        >
          CONFIRM
        </Button>
      </LoanModal>
    </section>
  );
}
