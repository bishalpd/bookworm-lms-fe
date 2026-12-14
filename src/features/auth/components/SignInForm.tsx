"use client";
import { BrandLogo } from "@/components/shared/brand-logo";
import { Form } from "antd";
import { authFieldRule, loginSchema } from "../auth.schema";
import type { LoginInput, SignInFormProps } from "../auth.types";
import { useAuthSubmission } from "../use-auth-submission";
import { authFieldErrors } from "../auth.submission";
import {
  AuthButton,
  AuthFormError,
  AuthFormStatus,
  AuthInput,
  AuthPasswordInput,
} from "./AuthControls";

export function SignInForm({
  submitAction,
  registrationComplete = false,
}: SignInFormProps) {
  const [form] = Form.useForm<LoginInput>();
  const submission = useAuthSubmission({
    submitAction,
    onError: (error) => {
      form.setFields(authFieldErrors(error.fields, ["username", "password"]));
    },
    onSuccess: () => form.setFieldsValue({ password: "" }),
  });
  return (
    <section aria-labelledby="sign-in-title">
      <div className="auth-brand">
        <BrandLogo markOnly />
      </div>
      <div className="auth-heading">
        <h1 id="sign-in-title">Welcome Back !!</h1>
        <p>Please enter your credentials to log in</p>
      </div>
      {registrationComplete && (
        <AuthFormStatus message="Account created. Sign in to continue." />
      )}
      <Form<LoginInput>
        name="sign-in"
        noValidate
        form={form}
        className="auth-form"
        layout="vertical"
        requiredMark={false}
        disabled={submission.pending}
        aria-busy={submission.pending}
        onValuesChange={submission.clearFeedback}
        onFinish={(values) => submission.submit(loginSchema.parse(values))}
        scrollToFirstError={{ focus: true }}
      >
        <Form.Item
          name="username"
          label="Username or email"
          rules={[authFieldRule(loginSchema.shape.username)]}
        >
          <AuthInput
            autoComplete="username"
            autoCapitalize="none"
            spellCheck={false}
            placeholder="Username or email"
          />
        </Form.Item>
        <Form.Item
          name="password"
          label="Password"
          rules={[authFieldRule(loginSchema.shape.password)]}
        >
          <AuthPasswordInput
            autoComplete="current-password"
            disabled={submission.pending}
            placeholder="Password"
          />
        </Form.Item>
        <AuthFormError message={submission.error} />
        <AuthFormStatus
          message={
            submission.feedback === "success"
              ? "You have signed in successfully."
              : submission.feedback === "unavailable"
                ? "Sign in is not available yet. This form has not submitted your credentials."
                : undefined
          }
        />
        <AuthButton pending={submission.pending}>SIGN IN</AuthButton>
      </Form>
    </section>
  );
}
