"use client";
import { forwardRef, useState } from "react";
import { Button, Input } from "antd";
import type { InputProps, InputRef } from "antd";
import { EyeInvisibleOutlined, EyeOutlined } from "@ant-design/icons";

export const AuthInput = forwardRef<InputRef, InputProps>(
  function AuthInput(props, ref) {
    return (
      <Input
        {...props}
        ref={ref}
        className={`auth-input ${props.className ?? ""}`}
      />
    );
  },
);
export const AuthPasswordInput = forwardRef<
  InputRef,
  InputProps & { toggleLabel?: string }
>(function AuthPasswordInput({ toggleLabel = "password", ...props }, ref) {
  const [visible, setVisible] = useState(false);
  return (
    <Input
      {...props}
      ref={ref}
      type={visible ? "text" : "password"}
      className="auth-input auth-password"
      suffix={
        <button
          type="button"
          className="password-toggle"
          disabled={props.disabled}
          aria-label={`${visible ? "Hide" : "Show"} ${toggleLabel}`}
          aria-pressed={visible}
          onMouseDown={(event) => event.preventDefault()}
          onClick={() => setVisible((value) => !value)}
        >
          {visible ? (
            <EyeInvisibleOutlined aria-hidden="true" />
          ) : (
            <EyeOutlined aria-hidden="true" />
          )}
        </button>
      }
    />
  );
});
export function AuthButton({
  children,
  pending,
}: {
  children: React.ReactNode;
  pending: boolean;
}) {
  return (
    <Button
      className="auth-submit"
      type="primary"
      htmlType="submit"
      loading={pending}
      disabled={pending}
      aria-busy={pending}
      block
    >
      {children}
    </Button>
  );
}
export function AuthFormError({ message }: { message?: string }) {
  return message ? (
    <div className="auth-message auth-message-error" role="alert">
      {message}
    </div>
  ) : null;
}
export function AuthFormStatus({ message }: { message?: string }) {
  return message ? (
    <p className="auth-message" role="status">
      {message}
    </p>
  ) : null;
}
