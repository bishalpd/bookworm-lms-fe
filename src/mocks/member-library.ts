import type { MemberBook, MemberLibrary } from "@/features/member/member.types";
import { HttpError } from "@/lib/http/http-error";
export const previewDueDate = "Not available in preview";
export function seedMemberLibrary(userId: number): MemberLibrary {
  const inventory: MemberBook[] = Array.from({ length: 12 }, (_, i) => ({
    id: i + 1,
    name: [
      "Hibernate Core ~11th",
      "The Reading Journey",
      "Library Systems",
      "Stories of Tomorrow",
    ][i % 4],
    type: i % 4 === 3 ? "Fiction" : "Educational",
    language: "English",
    availability: i < 8 ? "Borrowed" : "Available",
  }));
  return {
    inventory,
    loans: [
      ...Array.from({ length: 4 }, (_, i) => ({
        id: i + 1,
        userId,
        books: inventory.slice(i * 2, i * 2 + 2).map((book) => ({ ...book })),
        dueDate: "28 - 12 - 2026",
        createdAt: "30-11-2026 10:39:43",
        status: "borrowed" as const,
      })),
      ...Array.from({ length: 5 }, (_, i) => ({
        id: i + 5,
        userId,
        books: [{ ...inventory[i], availability: "Available" as const }],
        dueDate: "20 - 11 - 2026",
        createdAt: "01-11-2026 09:15:00",
        returnedAt: "18-11-2026 10:20:00",
        status: "returned" as const,
      })),
    ],
  };
}
function conflict(message: string): never {
  throw new HttpError({
    status: 409,
    code: "MOCK_CONFLICT",
    message,
    fields: [],
  });
}
export function acquireMockBooks(
  state: MemberLibrary,
  userId: number,
  ids: readonly number[],
  timestamp: string,
): MemberLibrary {
  const unique = [...new Set(ids)];
  if (!unique.length) conflict("Select at least one available book.");
  const books = unique.map((id) =>
    state.inventory.find((book) => book.id === id),
  );
  if (books.some((book) => !book || book.availability !== "Available"))
    conflict(
      "A selected book is no longer available. Review your selection and try again.",
    );
  return {
    inventory: state.inventory.map((book) =>
      unique.includes(book.id) ? { ...book, availability: "Borrowed" } : book,
    ),
    loans: [
      ...state.loans,
      {
        id: Math.max(0, ...state.loans.map((loan) => loan.id)) + 1,
        userId,
        books: (books as MemberBook[]).map((book) => ({
          ...book,
          availability: "Borrowed",
        })),
        dueDate: previewDueDate,
        createdAt: timestamp,
        status: "borrowed",
      },
    ],
  };
}
export function returnMockLoan(
  state: MemberLibrary,
  userId: number,
  loanId: number,
  timestamp: string,
): MemberLibrary {
  const loan = state.loans.find(
    (loan) => loan.id === loanId && loan.userId === userId,
  );
  if (!loan || loan.status !== "borrowed")
    conflict("This borrowing record is not available for return.");
  const ids = new Set(loan.books.map((book) => book.id));
  return {
    inventory: state.inventory.map((book) =>
      ids.has(book.id) ? { ...book, availability: "Available" } : book,
    ),
    loans: state.loans.map((row) =>
      row.id === loanId
        ? { ...row, status: "returned", returnedAt: timestamp }
        : row,
    ),
  };
}
