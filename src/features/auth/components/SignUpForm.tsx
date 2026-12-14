"use client";
import { BrandLogo } from "@/components/shared/brand-logo";
import { Form } from "antd";
import {
  authFieldRule,
  registrationSchema,
  signUpSchema,
  toRegistrationInput,
} from "../auth.schema";
import type { SignUpFormProps, SignUpValues } from "../auth.types";
import { useAuthSubmission } from "../use-auth-submission";
import { authFieldErrors } from "../auth.submission";
import {
  AuthButton,
  AuthFormError,
  AuthFormStatus,
  AuthInput,
  AuthPasswordInput,
} from "./AuthControls";

export function SignUpForm({ submitAction }: SignUpFormProps) {
  const [form] = Form.useForm<SignUpValues>();
  const submission = useAuthSubmission({
    submitAction,
    onError: (error) => {
      form.setFields(
        authFieldErrors(error.fields, [
          "name",
          "email",
          "username",
          "password",
        ]),
      );
    },
    onSuccess: () => form.setFieldsValue({ password: "", confirmPassword: "" }),
  });
  return (
    <section aria-labelledby="sign-up-title">
      <div className="auth-heading">
        <div className="auth-sign-up-title">
          <h1 id="sign-up-title">Sign Up</h1>
          <div className="auth-brand">
            <BrandLogo markOnly />
          </div>
        </div>
        <p>Please provide your information to sign up</p>
      </div>
      <Form<SignUpValues>
        name="sign-up"
        noValidate
        form={form}
        className="auth-form auth-form-sign-up"
        layout="vertical"
        requiredMark={false}
        disabled={submission.pending}
        aria-busy={submission.pending}
        onValuesChange={submission.clearFeedback}
        onFinish={(values) => submission.submit(toRegistrationInput(values))}
        scrollToFirstError={{ focus: true }}
      >
        <Form.Item
          name="name"
          label="Name"
          rules={[authFieldRule(registrationSchema.shape.name)]}
        >
          <AuthInput autoComplete="name" placeholder="Name" maxLength={100} />
        </Form.Item>
        <Form.Item
          name="email"
          label="Email"
          rules={[authFieldRule(registrationSchema.shape.email)]}
        >
          <AuthInput
            type="email"
            autoComplete="email"
            autoCapitalize="none"
            spellCheck={false}
            placeholder="Email"
          />
        </Form.Item>
        <Form.Item
          name="username"
          label="Username"
          rules={[authFieldRule(registrationSchema.shape.username)]}
        >
          <AuthInput
            autoComplete="username"
            autoCapitalize="none"
            spellCheck={false}
            placeholder="Username"
            maxLength={50}
          />
        </Form.Item>
        <Form.Item
          name="password"
          label="Password"
          rules={[authFieldRule(registrationSchema.shape.password)]}
        >
          <AuthPasswordInput
            autoComplete="new-password"
            disabled={submission.pending}
            placeholder="Password"
          />
        </Form.Item>
        <Form.Item
          name="confirmPassword"
          label="Confirm password"
          dependencies={["password"]}
          rules={[
            authFieldRule(signUpSchema.shape.confirmPassword),
            {
              validator: async (_, value) => {
                if (value && value !== form.getFieldValue("password"))
                  throw new Error("Passwords do not match");
              },
            },
          ]}
        >
          <AuthPasswordInput
            autoComplete="new-password"
            toggleLabel="confirm password"
            disabled={submission.pending}
            placeholder="Confirm password"
          />
        </Form.Item>
        <AuthFormError message={submission.error} />
        <AuthFormStatus
          message={
            submission.feedback === "success"
              ? "Your account has been created. You can now sign in."
              : submission.feedback === "unavailable"
                ? "Sign up is not available yet. This form has not created an account."
                : undefined
          }
        />
        <AuthButton pending={submission.pending}>SIGN UP</AuthButton>
      </Form>
    </section>
  );
}
