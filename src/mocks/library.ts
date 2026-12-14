import type { Book } from "@/features/books/books.types";
import type { Branch } from "@/features/branches/branches.types";
export const savedBy = { name: "Alex Morgan", role: "Admin" };
export function seedBooks(): Book[] {
  return Array.from({ length: 11 }, (_, i) => ({
    id: i + 1,
    name:
      i === 0
        ? "Hibernate Core ~11th"
        : ["The Reading Journey", "Library Systems", "Stories of Tomorrow"][
            i % 3
          ],
    author: "Jordan Ellis",
    type: i % 3 ? "Educational" : "Fiction",
    language: "English",
    quantity: 4,
    description:
      "A fictional library title for the BookWorm development preview.",
    availability: i % 3 === 1 ? "Borrowed" : "Available",
    savedBy,
  }));
}
export function seedBranches(): Branch[] {
  return Array.from({ length: 12 }, (_, i) => ({
    id: i + 1,
    name: ["BookWorm Central", "BookWorm Riverside", "BookWorm North"][i % 3],
    contactNo: `040000${String(i + 1).padStart(4, "0")}`,
    location: ["Central District", "Riverside", "North District"][i % 3],
    savedBy,
  }));
}
export interface Loan {
  id: number;
  userId: number;
  dueDate: string;
  createdAt: string;
  status: "borrowed" | "overdue";
  books: Pick<Book, "id" | "name" | "type" | "language">[];
}
export function seedLoans(): Loan[] {
  const books = seedBooks();
  return Array.from({ length: 12 }, (_, i) => ({
    id: i + 1,
    userId: i + 21,
    dueDate: i % 3 === 0 ? "07 - 12 - 2026" : "28 - 12 - 2026",
    createdAt: "30-11-2026 10:39:43",
    status: i % 3 === 0 ? "overdue" : "borrowed",
    books: books
      .slice(i % 4, (i % 4) + 4)
      .map(({ id, name, type, language }) => ({ id, name, type, language })),
  }));
}
