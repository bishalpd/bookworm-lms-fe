"use client";
import { LiveBooksPage } from "./live-books-page";
import { useQueryScope } from "@/providers/QueryProvider";
import { z } from "zod";
import { ManagementScreen } from "@/features/shared/management-screen";
import { useBooks } from "./hooks/useBooks";
const required = (label: string) =>
  z
    .string({ error: `Enter ${label.toLowerCase()}` })
    .trim()
    .min(1, `Enter ${label.toLowerCase()}`)
    .max(200);
export const bookSchema = z.object({
  name: required("Name"),
  author: required("Author"),
  language: required("Language"),
  type: required("Type"),
  quantity: z
    .number({ error: "Enter a positive integer quantity" })
    .int()
    .positive("Enter a positive integer quantity"),
  description: required("Description").max(2000),
});
export function BooksPage() {
  const scope = useQueryScope();
  return scope.source === "live" ? <LiveBooksPage /> : <MockBooksPage />;
}
function MockBooksPage() {
  const { query, mutation } = useBooks();
  return (
    <ManagementScreen
      noun="Book"
      query={query}
      mutation={mutation}
      schema={bookSchema}
      rounded
      searchFields={["type"]}
      columns={[
        { key: "name", label: "Name" },
        { key: "author", label: "Author" },
        { key: "type", label: "Type" },
        { key: "language", label: "Language" },
        { key: "availability", label: "Availability" },
      ]}
      fields={[
        { name: "name", label: "Name" },
        { name: "author", label: "Author" },
        { name: "language", label: "Language" },
        { name: "type", label: "Type", paired: true },
        { name: "quantity", label: "Quantity", kind: "number", paired: true },
        { name: "description", label: "Description", kind: "textarea" },
      ]}
    />
  );
}
