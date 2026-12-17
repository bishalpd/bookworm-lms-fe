"use client";
import { useState } from "react";
import { ManagementScreen } from "@/features/shared/management-screen";
import { useTablePage } from "@/features/shared/use-search";
import { booksApi } from "@/services/books/books.api";
import { bookInputSchema } from "./books.contracts";
import { useLiveBooks } from "./hooks/useLiveBooks";
import { BookLookupSelect } from "./components/book-lookup-select";
export function LiveBooksPage() {
  const [search, setSearch] = useState("");
  const page = useTablePage(search);
  const { query, mutation, pageInfo } = useLiveBooks(
    search,
    page.page,
    page.pageSize,
  );
  return (
    <ManagementScreen
      noun="Book"
      rounded
      query={query}
      mutation={mutation}
      schema={bookInputSchema}
      searchFields={["type"]}
      onSearch={setSearch}
      loadDetail={booksApi.detail}
      pagination={
        pageInfo
          ? { ...page, total: pageInfo.total, busy: query.isFetching }
          : undefined
      }
      formNote={
        <p className="book-inventory-note">
          Quantities are managed through physical book copies.
        </p>
      }
      columns={[
        { key: "name", label: "Name" },
        { key: "author", label: "Author" },
        { key: "type", label: "Type" },
        { key: "language", label: "Language" },
        { key: "availability", label: "Availability" },
      ]}
      fields={[
        { name: "name", label: "Name" },
        {
          name: "authorId",
          label: "Author",
          detailKey: "author",
          control: <BookLookupSelect resource="authors" />,
        },
        { name: "language", label: "Language" },
        {
          name: "categoryId",
          label: "Type",
          detailKey: "type",
          control: <BookLookupSelect resource="categories" />,
        },
        { name: "description", label: "Description", kind: "textarea" },
      ]}
    />
  );
}
