"use client";
import { useEffect } from "react";
import { Pagination } from "antd";
export interface TablePaginationProps {
  page: number;
  pageSize: number;
  total: number;
  busy?: boolean;
  onChange: (page: number, pageSize: number) => void;
}
export function TablePagination({
  page,
  pageSize,
  total,
  busy,
  onChange,
}: TablePaginationProps) {
  const lastPage = Math.max(1, Math.ceil(total / pageSize));
  useEffect(() => {
    if (!busy && page > lastPage) onChange(lastPage, pageSize);
  }, [busy, page, lastPage, pageSize, onChange]);
  return (
    <nav
      aria-label="Table pagination"
      style={{ display: "flex", justifyContent: "flex-end", padding: "16px 0" }}
    >
      <Pagination
        current={page}
        pageSize={pageSize}
        total={total}
        onChange={onChange}
        disabled={busy}
        showSizeChanger
        pageSizeOptions={[10, 20, 50, 100]}
        showTotal={(count) => `${count} records`}
      />
    </nav>
  );
}
