"use client";
import { useRef, useState } from "react";
import type { HttpErrorDetails } from "@/lib/http/http-error";
import type { AuthFeedback, AuthSubmitAction } from "./auth.types";
import { performAuthSubmission } from "./auth.submission";
import { useQueryClient } from "@tanstack/react-query";
import { useRouter } from "next/navigation";
import { resetAuthExpiryNotification } from "@/lib/http/browser-client";

export function useAuthSubmission<T>({
  submitAction,
  onError,
  onSuccess,
}: {
  submitAction?: AuthSubmitAction<T>;
  onError: (error: HttpErrorDetails) => void;
  onSuccess: () => void;
}) {
  const locked = useRef(false);
  const client = useQueryClient();
  const router = useRouter();
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");
  const [feedback, setFeedback] = useState<AuthFeedback>(null);
  function clearFeedback() {
    setError("");
    setFeedback(null);
  }
  async function submit(input: T) {
    if (locked.current) return;
    locked.current = true;
    setPending(true);
    clearFeedback();
    try {
      const result = await performAuthSubmission(submitAction, input);
      if (result.kind === "error") {
        setError(result.error.message);
        onError(result.error);
      } else {
        setFeedback(result.kind);
        if (result.kind === "success") {
          onSuccess();
          client.clear();
          resetAuthExpiryNotification();
          router.replace(result.navigation.redirectTo);
          router.refresh();
        }
      }
    } finally {
      locked.current = false;
      setPending(false);
    }
  }
  return { pending, error, feedback, submit, clearFeedback };
}
