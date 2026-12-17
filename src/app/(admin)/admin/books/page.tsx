import { requireRole } from "@/lib/auth/authorization";
import { BooksPage } from "@/features/books/books-page";
export default async function Page() {
  await requireRole("admin");
  return <BooksPage />;
}
