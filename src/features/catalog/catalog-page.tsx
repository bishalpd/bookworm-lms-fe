"use client";
import { useQueryScope } from "@/providers/QueryProvider";
import { LiveCatalogPage } from "./live-catalog-page";
import { useSearch } from "@/features/shared/use-search";
import "@/features/shared/library.css";
import { useState } from "react";
import { Button, Modal, Tooltip } from "antd";
import { ReadFilled } from "@ant-design/icons";
import {
  ErrorState,
  LoadingState,
  ManagementTable,
  SearchInput,
} from "@/components/shared/ui";
import { useAppStore } from "@/providers/StoreProvider";
import { getErrorMessage } from "@/lib/http/http-error";
import type { Loan } from "@/mocks/library";
import { useCatalog } from "./hooks/useCatalog";
import {
  LoanDetailsTable,
  LoanSummary,
} from "@/components/shared/loan-details";
export function CatalogPage() {
  const scope = useQueryScope();
  return scope.source === "live" ? (
    <LiveCatalogPage key={scope.userId} />
  ) : (
    <MockCatalogPage />
  );
}
function MockCatalogPage() {
  const tab = useAppStore((state) => state.catalogTab);
  const setTab = useAppStore((state) => state.setCatalogTab);
  const { search, setSearch, term } = useSearch();
  const [selected, setSelected] = useState<Loan | null>(null);
  const query = useCatalog(tab, term);
  const rows = query.data ?? [];
  return (
    <section className="catalog-page" aria-label="Administrator catalog">
      <h1 className="sr-only">Catalog</h1>
      <div className="catalog-toolbar">
        <div className="catalog-tabs" role="group" aria-label="Catalog lists">
          <Button
            aria-pressed={tab === "borrowed"}
            type={tab === "borrowed" ? "primary" : "default"}
            onClick={() => setTab("borrowed")}
          >
            Borrowed Books
          </Button>
          <Button
            aria-pressed={tab === "overdue"}
            type={tab === "overdue" ? "primary" : "default"}
            onClick={() => setTab("overdue")}
          >
            Overdue Borrowers
          </Button>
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
          empty={!rows.length}
          emptyMessage="No borrowing records found."
        >
          {rows.map((row) => (
            <tr key={row.id}>
              <td>{String(row.id).padStart(3, "0")}</td>
              <td>{String(row.userId).padStart(3, "0")}</td>
              <td>{String(row.books.length).padStart(3, "0")} Books</td>
              <td>{row.dueDate}</td>
              <td>{row.createdAt}</td>
              <td>
                <Tooltip title="View details">
                  <button
                    className="row-action view"
                    aria-label={`View borrowing ${row.id}`}
                    onClick={() => setSelected(row)}
                  >
                    <ReadFilled />
                  </button>
                </Tooltip>
              </td>
            </tr>
          ))}
        </ManagementTable>
      )}
      <Modal
        open={selected !== null}
        onCancel={() => setSelected(null)}
        title={<span className="sr-only">Borrowing details</span>}
        footer={null}
        width={850}
        centered
        className="loan-modal"
        destroyOnHidden
      >
        {selected && (
          <>
            <div className="loan-details">
              <LoanDetailsTable loan={selected} />
            </div>
            <div className="loan-footer">
              <LoanSummary loan={selected} />
              <Button type="primary" onClick={() => setSelected(null)}>
                CLOSE
              </Button>
            </div>
          </>
        )}
      </Modal>
    </section>
  );
}
