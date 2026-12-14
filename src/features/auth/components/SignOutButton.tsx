"use client";
import { useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { useQueryClient } from "@tanstack/react-query";
import { LogoutOutlined } from "@ant-design/icons";
import { signOutAction } from "../auth.actions";
import { resetAuthExpiryNotification } from "@/lib/http/browser-client";
import { normalizeHttpError } from "@/lib/http/http-error";
import { useAppStore } from "@/providers/StoreProvider";

export function SignOutButton({
  className = "primary-button",
}: {
  className?: string;
}) {
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");
  const locked = useRef(false);
  const router = useRouter();
  const client = useQueryClient();
  const reset = useAppStore((state) => state.reset);
  async function signOut() {
    if (locked.current) return;
    locked.current = true;
    setPending(true);
    setError("");
    try {
      const result = await signOutAction();
      if (!result.ok) {
        setError(result.error.message);
        return;
      }
      client.clear();
      reset();
      resetAuthExpiryNotification();
      router.replace(result.data.redirectTo);
      router.refresh();
    } catch (error) {
      setError(normalizeHttpError(error).message);
    } finally {
      locked.current = false;
      setPending(false);
    }
  }
  return (
    <>
      <button
        className={className}
        type="button"
        aria-label="Log Out"
        disabled={pending}
        aria-busy={pending}
        onClick={signOut}
      >
        <LogoutOutlined aria-hidden="true" />
        <span>{pending ? "Signing out…" : "Log Out"}</span>
      </button>
      {error && <p role="alert">{error}</p>}
    </>
  );
}
