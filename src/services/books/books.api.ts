import { browserHttp } from "@/lib/http/browser-client";
import { pageSchema, savedBy } from "@/services/management/contracts";
import {
  bookListSchema,
  bookDetailSchema,
  lookupSchema,
  type BookCatalogInput,
  type CatalogBook,
} from "@/features/books/books.contracts";
import type { z } from "zod";
const map = (
  book: z.infer<typeof bookDetailSchema> &
    Partial<z.infer<typeof bookListSchema>>,
): CatalogBook => ({
  id: book.id,
  name: book.name,
  authorId: book.author_id,
  categoryId: book.category_id,
  author: book.author.name,
  type: book.category.name,
  language: book.language,
  description: book.description ?? "",
  availability: book.is_available
    ? "Available"
    : (book.borrowed_quantity ?? 0) > 0
      ? "Borrowed"
      : "Unavailable",
  savedBy: savedBy(book.creator),
});
export const booksApi = {
  list: async (search = "", signal?: AbortSignal, page = 1, pageSize = 10) => {
    const result = await browserHttp.get("/admin/books", {
      params: { search, page, page_size: pageSize },
      signal,
      schema: pageSchema(bookListSchema),
    });
    return { ...result, items: result.items.map(map) };
  },
  detail: async (id: number, signal?: AbortSignal) =>
    map(
      await browserHttp.get(`/admin/books/${id}`, {
        signal,
        schema: bookDetailSchema,
      }),
    ),
  save: async (input: BookCatalogInput, id?: number) => {
    const body = {
      name: input.name,
      author_id: input.authorId,
      category_id: input.categoryId,
      language: input.language,
      description: input.description ?? null,
    };
    return map(
      id === undefined
        ? await browserHttp.post("/admin/books", body, {
            schema: bookDetailSchema,
          })
        : await browserHttp.patch(`/admin/books/${id}`, body, {
            schema: bookDetailSchema,
          }),
    );
  },
  remove: (id: number) => browserHttp.delete(`/admin/books/${id}`),
  lookup: (
    resource: "authors" | "categories",
    search: string,
    page: number,
    signal?: AbortSignal,
  ) =>
    browserHttp.get(`/admin/${resource}`, {
      params: { search, page, page_size: 20 },
      signal,
      schema: pageSchema(lookupSchema),
    }),
  lookupDetail: (
    resource: "authors" | "categories",
    id: number,
    signal?: AbortSignal,
  ) =>
    browserHttp.get(`/admin/${resource}/${id}`, {
      signal,
      schema: lookupSchema,
    }),
};
