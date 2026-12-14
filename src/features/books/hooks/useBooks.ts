"use client";
import { useMockManagement } from "@/features/shared/use-mock-management";
import { seedBooks, savedBy } from "@/mocks/library";
import type { Book, BookInput } from "../books.types";
export function useBooks() {
  return useMockManagement<Book, BookInput>(
    "books",
    seedBooks,
    (input, id, previous) => ({
      ...input,
      id,
      availability: previous?.availability ?? "Available",
      savedBy,
    }),
  );
}
