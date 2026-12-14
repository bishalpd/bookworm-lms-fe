import {
  normalizeHttpError,
  type FieldError,
  type HttpErrorDetails,
} from "@/lib/http/http-error";
import type { AuthSubmitAction, AuthNavigation } from "./auth.types";

export type SubmissionOutcome =
  | { kind: "unavailable" }
  | { kind: "success"; navigation: AuthNavigation }
  | { kind: "error"; error: HttpErrorDetails };
/** No default transport or simulated success. Pages opt into a real Server Action later. */
export async function performAuthSubmission<T>(
  action: AuthSubmitAction<T> | undefined,
  input: T,
): Promise<SubmissionOutcome> {
  if (!action) return { kind: "unavailable" };
  try {
    const result = await action(input);
    return result.ok
      ? { kind: "success", navigation: result.data }
      : { kind: "error", error: result.error };
  } catch (error) {
    return { kind: "error", error: normalizeHttpError(error).toJSON() };
  }
}
export function authFieldErrors<const Name extends string>(
  fields: FieldError[],
  names: readonly Name[],
) {
  return fields.flatMap((issue) => {
    const name = names.find(
      (value) => value === issue.field.replace(/^body\./, ""),
    );
    return name === undefined ? [] : [{ name, errors: [issue.message] }];
  });
}
