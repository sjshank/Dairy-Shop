import { Alert, Button, Stack, TextField, Typography } from "@mui/material";
import Link from "next/link";
import { useRouter } from "next/router";
import { FormEvent, ReactNode, useState } from "react";
import { ApiRequestError } from "@/resources/base";
import { useLogin } from "@/resources/auth";
import { useStatusAlertActions } from "@/stores/status-alert";
import { AuthCard } from "./auth-card";

type LoginErrors = Partial<Record<"email" | "password", string>>;

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/**
 * Sign-in form. On success the route guard sends the user to the page they came from.
 * @returns login view
 */
export const LoginView = (): ReactNode => {
  const { query } = useRouter();
  const login = useLogin();
  const { show } = useStatusAlertActions();
  const [form, setForm] = useState({ email: "", password: "" });
  const [errors, setErrors] = useState<LoginErrors>({});

  const handleChange = (field: keyof typeof form) => (e: React.ChangeEvent<HTMLInputElement>) => {
    setForm((prev) => ({ ...prev, [field]: e.target.value }));
    setErrors((prev) => ({ ...prev, [field]: undefined }));
  };

  const handleSubmit = (event: FormEvent) => {
    event.preventDefault();
    const nextErrors: LoginErrors = {};
    if (!EMAIL_PATTERN.test(form.email.trim())) nextErrors.email = "Enter a valid email";
    if (!form.password) nextErrors.password = "Enter your password";
    setErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) return;

    login.mutate(
      { email: form.email.trim(), password: form.password },
      { onSuccess: ({ user }) => show(`Welcome back, ${user.name}`, "success") },
    );
  };

  const submitError = login.error instanceof ApiRequestError ? login.error : null;
  const registerHref =
    typeof query.redirect === "string" ? `/register?redirect=${encodeURIComponent(query.redirect)}` : "/register";

  return (
    <AuthCard title="Sign in" subtitle="Sign in to manage your cart and orders.">
      <form noValidate onSubmit={handleSubmit}>
        <Stack spacing={2}>
          {submitError && <Alert severity="error">{submitError.message}</Alert>}
          <TextField
            label="Email"
            type="email"
            autoComplete="email"
            required
            autoFocus
            value={form.email}
            onChange={handleChange("email")}
            error={!!errors.email}
            helperText={errors.email}
            slotProps={{ htmlInput: { maxLength: 254 } }}
          />
          <TextField
            label="Password"
            type="password"
            autoComplete="current-password"
            required
            value={form.password}
            onChange={handleChange("password")}
            error={!!errors.password}
            helperText={errors.password}
            slotProps={{ htmlInput: { maxLength: 128 } }}
          />
          <Button type="submit" variant="contained" size="large" disabled={login.isPending}>
            {login.isPending ? "Signing in..." : "Sign in"}
          </Button>
        </Stack>
      </form>
      <Typography variant="body2" color="text.secondary">
        New here? <Link href={registerHref}>Create an account</Link>
      </Typography>
    </AuthCard>
  );
};
