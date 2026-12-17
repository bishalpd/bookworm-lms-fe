"use client";
import { LiveMemberCatalog } from "./catalog/live-member-catalog";
import { useSearch } from "@/features/shared/use-search";
import { useRef, useState } from "react";
import Link from "next/link";
import { Alert, App, Button } from "antd";
import { ReadFilled, RollbackOutlined } from "@ant-design/icons";
import { MemberBrandedArea } from "@/components/layout/member-shell";
import {
  ErrorState,
  LoadingState,
  ManagementTable,
  SearchInput,
} from "@/components/shared/ui";
import { LoanModal } from "@/components/shared/loan-details";
import { getErrorMessage } from "@/lib/http/http-error";
import { useQueryScope } from "@/providers/QueryProvider";
import {
  useMemberLibrary,
  useMemberLibraryMutation,
} from "./hooks/useMemberLibrary";
import type { MemberLoan, MemberTab } from "./member.types";
export function MemberCatalog({ tab }: { tab: MemberTab }) {
  const scope = useQueryScope();
  return scope.source === "live" ? (
    <LiveMemberCatalog key={`${scope.userId}:${tab}`} tab={tab} />
  ) : (
    <MockMemberCatalog tab={tab} />
  );
}
function MockMemberCatalog({ tab }: { tab: MemberTab }) {
  const { search, setSearch, term } = useSearch();
  const [selected, setSelected] = useState<MemberLoan | null>(null);
  const [error, setError] = useState("");
  const locked = useRef(false);
  const query = useMemberLibrary();
  const mutation = useMemberLibraryMutation("return");
  const scope = useQueryScope();
  const { message } = App.useApp();
  const rows = (query.data?.loans ?? []).filter(
    (loan) =>
      loan.userId === scope.userId &&
      loan.status === tab &&
      String(loan.id).includes(term.trim()),
  );
  const close = () => {
    if (!locked.current) {
      setSelected(null);
      setError("");
    }
  };
  return (
    <section className="member-catalog catalog-page">
      <h1 className="sr-only">Your Catalog</h1>
      <div className="catalog-toolbar">
        <nav className="catalog-tabs" aria-label="Your borrowing lists">
          <Link
            className={tab === "borrowed" ? "member-tab active" : "member-tab"}
            href="/member/catalog?tab=borrowed"
            aria-current={tab === "borrowed" ? "page" : undefined}
          >
            Borrowed Books
          </Link>
          <Link
            className={tab === "returned" ? "member-tab active" : "member-tab"}
            href="/member/catalog?tab=returned"
            aria-current={tab === "returned" ? "page" : undefined}
          >
            Returned Books
          </Link>
        </nav>
        <SearchInput
          value={search}
          onChange={setSearch}
          placeholder="Search by ID"
        />
      </div>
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
              "User ID",
              "Amount",
              "Due Date",
              "Date & Time",
              "Action",
            ]}
            empty={!rows.length}
            emptyMessage={`No ${tab} books found.`}
          >
            {rows.map((loan) => (
              <tr key={loan.id}>
                <td>{String(loan.id).padStart(3, "0")}</td>
                <td>{String(loan.userId).padStart(3, "0")}</td>
                <td>{String(loan.books.length).padStart(3, "0")} Books</td>
                <td>{loan.dueDate}</td>
                <td>{loan.createdAt}</td>
                <td>
                  {tab === "borrowed" ? (
                    <Button
                      type="primary"
                      className="return-book-button"
                      icon={<RollbackOutlined />}
                      aria-label={`Return borrowing ${loan.id}`}
                      onClick={() => {
                        setSelected(loan);
                        setError("");
                      }}
                    >
                      Return
                    </Button>
                  ) : (
                    <button
                      className="row-action view"
                      aria-label={`View returned borrowing ${loan.id}`}
                      onClick={() => setSelected(loan)}
                    >
                      <ReadFilled />
                    </button>
                  )}
                </td>
              </tr>
            ))}
          </ManagementTable>
        )}
      </MemberBrandedArea>
      <LoanModal
        open={selected !== null}
        title={
          tab === "borrowed"
            ? "Return books confirmation"
            : "Returned books details"
        }
        books={selected?.books ?? []}
        id={selected?.id ?? "—"}
        dueDate={selected?.dueDate ?? "—"}
        onClose={close}
        busy={mutation.isPending}
      >
        {error && <Alert type="error" title={error} />}
        {tab === "borrowed" ? (
          <>
            <Button disabled={mutation.isPending} onClick={close}>
              CANCEL
            </Button>
            <Button
              type="primary"
              loading={mutation.isPending}
              onClick={() => {
                if (!selected || locked.current) return;
                locked.current = true;
                mutation.mutate(
                  { loanId: selected.id },
                  {
                    onSuccess: () => {
                      locked.current = false;
                      close();
                      void message.success("Books returned in mock preview");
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
              RETURN
            </Button>
          </>
        ) : (
          <Button type="primary" onClick={close}>
            CLOSE
          </Button>
        )}
      </LoanModal>
    </section>
  );
}
