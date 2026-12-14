"use client";
import { Button, Modal } from "antd";
import { DeleteFilled } from "@ant-design/icons";
import "@/features/shared/library.css";
interface LoanBook {
  id: number;
  name: string;
  type: string;
  language: string;
}
export function LoanDetailsTable({
  loan,
  onRemove,
  busy = false,
}: {
  loan: { books: readonly LoanBook[] };
  onRemove?: (id: number) => void;
  busy?: boolean;
}) {
  return (
    <table>
      <thead>
        <tr>
          {[
            "Book ID",
            "Name",
            "Type",
            "Language",
            ...(onRemove ? ["Action"] : []),
          ].map((label) => (
            <th key={label} scope="col">
              {label}
            </th>
          ))}
        </tr>
      </thead>
      <tbody>
        {loan.books.map((book) => (
          <tr key={book.id}>
            <td>{book.id}</td>
            <td>{book.name}</td>
            <td>{book.type}</td>
            <td>{book.language}</td>
            {onRemove && (
              <td>
                <button
                  className="row-action delete"
                  disabled={busy}
                  onClick={() => onRemove(book.id)}
                  aria-label={`Remove ${book.name} (${book.id})`}
                >
                  <DeleteFilled />
                </button>
              </td>
            )}
          </tr>
        ))}
      </tbody>
    </table>
  );
}
export function LoanSummary({
  loan,
}: {
  loan: { id: number | string; dueDate: string; books: readonly unknown[] };
}) {
  return (
    <div className="loan-summary">
      <div>
        <span>ID</span>
        <strong>{loan.id}</strong>
      </div>
      <dl>
        <div>
          <dt>Total Books :</dt>
          <dd>{String(loan.books.length).padStart(2, "0")} Books</dd>
        </div>
        <div>
          <dt>Due Date :</dt>
          <dd>{loan.dueDate}</dd>
        </div>
      </dl>
    </div>
  );
}
export function LoanModal({
  open,
  title,
  books,
  id,
  dueDate,
  onClose,
  onRemove,
  busy = false,
  children,
}: {
  open: boolean;
  title: string;
  books: readonly LoanBook[];
  id: number | string;
  dueDate: string;
  onClose: () => void;
  onRemove?: (id: number) => void;
  busy?: boolean;
  children?: React.ReactNode;
}) {
  return (
    <Modal
      open={open}
      onCancel={onClose}
      title={<span className="sr-only">{title}</span>}
      footer={null}
      width={850}
      centered
      className="loan-modal member-loan-modal"
      destroyOnHidden
      keyboard={!busy}
      closable={!busy}
      mask={{ closable: !busy }}
    >
      <div className="loan-details">
        <LoanDetailsTable loan={{ books }} onRemove={onRemove} busy={busy} />
        {!books.length && <p className="loan-empty">No books selected.</p>}
      </div>
      <div className="loan-footer">
        <LoanSummary loan={{ id, books, dueDate }} />
        <div className="loan-actions">
          {children ?? (
            <Button type="primary" onClick={onClose}>
              CLOSE
            </Button>
          )}
        </div>
      </div>
    </Modal>
  );
}
