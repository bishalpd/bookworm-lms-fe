import "server-only";
import { z } from "zod";
import { HttpError } from "@/lib/http/http-error";

// Lazy validation permits builds without deployment secrets/configuration.
export function getServerEnv() {
  const parsed = z
    .object({
      BACKEND_API_URL: z.url().refine((value) => {
        const url = new URL(value);
        return (
          ["http:", "https:"].includes(url.protocol) &&
          !url.username &&
          !url.password &&
          !url.search &&
          !url.hash &&
          url.pathname === "/"
        );
      }),
    })
    .safeParse({ BACKEND_API_URL: process.env.BACKEND_API_URL });
  if (!parsed.success)
    throw new HttpError({
      status: 500,
      code: "CONFIGURATION_ERROR",
      message: "The backend connection is not configured.",
      fields: [],
    });
  return parsed.data;
}
