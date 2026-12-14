"use client";
import { useSyncExternalStore } from "react";
const subscribeToClient = () => () => {};
const clientSnapshot = () => true;
const serverSnapshot = () => false;
import { Button, Input, Modal, Tooltip, Alert, Spin } from "antd";
import {
  EditFilled,
  DeleteFilled,
  ReadFilled,
  PlusCircleFilled,
  SearchOutlined,
  CloseOutlined,
  TeamOutlined,
  ReadOutlined,
} from "@ant-design/icons";
export function PageHeader({
  title,
  children,
}: {
  title: string;
  children?: React.ReactNode;
}) {
  return (
    <div className="page-header">
      <h1>{title}</h1>
      <div className="page-tools">{children}</div>
    </div>
  );
}
export function AddButton({
  children,
  onClick,
}: {
  children: React.ReactNode;
  onClick: () => void;
}) {
  return (
    <Button
      type="primary"
      aria-label={typeof children === "string" ? children : undefined}
      icon={<PlusCircleFilled aria-hidden="true" />}
      onClick={onClick}
    >
      {children}
    </Button>
  );
}
export function SearchInput({
  value,
  onChange,
  placeholder,
}: {
  value: string;
  onChange: (value: string) => void;
  placeholder: string;
}) {
  return (
    <Input
      className="search-input"
      aria-label={placeholder}
      prefix={<SearchOutlined />}
      placeholder={placeholder}
      value={value}
      onChange={(event) => onChange(event.target.value)}
      allowClear
    />
  );
}
export function RowActions({
  onEdit,
  onDelete,
  onView,
  name,
}: {
  onEdit: () => void;
  onDelete: () => void;
  onView: () => void;
  name: string;
}) {
  return (
    <div className="row-actions">
      {[
        { label: "Edit", icon: EditFilled, action: onEdit },
        { label: "Delete", icon: DeleteFilled, action: onDelete },
        { label: "View", icon: ReadFilled, action: onView },
      ].map(({ label, icon: Icon, action }) => (
        <Tooltip title={label} key={label}>
          <button
            className={`row-action ${label.toLowerCase()}`}
            aria-label={`${label} ${name}`}
            onClick={action}
          >
            <Icon />
          </button>
        </Tooltip>
      ))}
    </div>
  );
}
export function ModalHeader({
  title,
  deletion = false,
  book = false,
}: {
  title: string;
  deletion?: boolean;
  book?: boolean;
}) {
  return (
    <div className="modal-heading">
      <span className="modal-icon">
        {deletion ? (
          <DeleteFilled />
        ) : book ? (
          <ReadOutlined />
        ) : (
          <TeamOutlined />
        )}
      </span>
      <h2>{title}</h2>
    </div>
  );
}
export function FormModal({
  open,
  title,
  children,
  onClose,
  busy = false,
  deletion = false,
  width = 470,
  className = "",
  forceRender = false,
  book = false,
}: {
  open: boolean;
  title: string;
  children: React.ReactNode;
  onClose: () => void;
  busy?: boolean;
  deletion?: boolean;
  width?: number;
  className?: string;
  forceRender?: boolean;
  book?: boolean;
}) {
  const mounted = useSyncExternalStore(
    subscribeToClient,
    clientSnapshot,
    serverSnapshot,
  );
  return (
    <Modal
      open={open}
      title={<ModalHeader title={title} deletion={deletion} book={book} />}
      footer={null}
      onCancel={onClose}
      width={width}
      centered
      destroyOnHidden={!forceRender}
      forceRender={forceRender && mounted}
      mask={{ closable: !busy }}
      keyboard={!busy}
      closable={!busy}
      closeIcon={<CloseOutlined />}
      className={`bookworm-modal ${className}`}
    >
      {children}
    </Modal>
  );
}
export function DetailModal({
  open,
  children,
  onClose,
  title = "View User",
  width,
  className,
  book,
}: {
  open: boolean;
  children: React.ReactNode;
  onClose: () => void;
  title?: string;
  width?: number;
  className?: string;
  book?: boolean;
}) {
  return (
    <FormModal
      open={open}
      title={title}
      onClose={onClose}
      width={width}
      className={className}
      book={book}
    >
      {children}
      <div className="single-footer">
        <Button type="primary" onClick={onClose}>
          CLOSE
        </Button>
      </div>
    </FormModal>
  );
}
export function DeleteConfirmation({
  open,
  onClose,
  onConfirm,
  busy,
  error,
}: {
  open: boolean;
  onClose: () => void;
  onConfirm: () => void;
  busy: boolean;
  error?: string;
}) {
  return (
    <FormModal
      open={open}
      title="Delete Confirmation"
      onClose={onClose}
      busy={busy}
      deletion
    >
      <p className="delete-message">
        Are you certain you wish to proceed with the deletion of the selected
        entry?
      </p>
      {error && <Alert type="error" title={error} showIcon />}
      <div className="single-footer">
        <Button type="primary" loading={busy} onClick={onConfirm}>
          CONFIRM
        </Button>
      </div>
    </FormModal>
  );
}
export function LoadingState() {
  return (
    <div className="state-panel" role="status">
      <Spin />
      <p>Loading records…</p>
    </div>
  );
}
export function ErrorState({
  message,
  retry,
}: {
  message: string;
  retry: () => void;
}) {
  return (
    <div className="state-panel" role="alert">
      <p>{message}</p>
      <Button onClick={retry}>Try again</Button>
    </div>
  );
}
export function ManagementTable({
  headers,
  children,
  empty = false,
  emptyMessage = "No users found.",
}: {
  headers: string[];
  children: React.ReactNode;
  empty?: boolean;
  emptyMessage?: string;
}) {
  return (
    <div className="management-panel">
      <table className="management-table">
        <thead>
          <tr>
            {headers.map((header) => (
              <th scope="col" key={header}>
                {header}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>{children}</tbody>
      </table>
      {empty && <p className="empty-state">{emptyMessage}</p>}
    </div>
  );
}
