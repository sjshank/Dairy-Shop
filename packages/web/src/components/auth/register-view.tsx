import { Alert, Button, Stack, TextField, Typography } from "@mui/material";
import Link from "next/link";
import { useRouter } from "next/router";
import { FormEvent, ReactNode, useState } from "react";
import { ApiRequestError } from "@/resources/base";
import { useRegister } from "@/resources/auth";
import { useStatusAlertActions } from "@/stores/status-alert";
import { AuthCard } from "./auth-card";

type RegisterField = "name" | "email" | "password";
type RegisterErrors = Partial<Record<RegisterField, string>>;

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/**
 * Validates the form (mirrors the backend `postRegisterDtoSchema`).
 * @param form - form values
 * @returns errors keyed by field
 */
const validate = (form: Record<RegisterField, string>): RegisterErrors => {
  const errors: RegisterErrors = {};
  if (form.name.trim().length < 2) errors.name = "Please enter your name";
  if (!EMAIL_PATTERN.test(form.email.trim())) errors.email = "Enter a valid email";
  if (form.password.length < 8) errors.password = "Use at least 8 characters";
  return errors;
};

/**
 * Registration form. New accounts are customers and are signed in straight away; the route guard
 * then sends the user to the page they came from.
 * @returns register view
 */
export const RegisterView = (): ReactNode => {
  const { query } = useRouter();
  const register = useRegister();
  const { show } = useStatusAlertActions();
  const [form, setForm] = useState<Record<RegisterField, string>>({ name: "", email: "", password: "" });
  const [errors, setErrors] = useState<RegisterErrors>({});

  const handleChange = (field: RegisterField) => (e: React.ChangeEvent<HTMLInputElement>) => {
    setForm((prev) => ({ ...prev, [field]: e.target.value }));
    setErrors((prev) => ({ ...prev, [field]: undefined }));
  };

  const handleSubmit = (event: FormEvent) => {
    event.preventDefault();
    const nextErrors = validate(form);
    setErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) return;

    register.mutate(
      { name: form.name.trim(), email: form.email.trim(), password: form.password },
      { onSuccess: ({ user }) => show(`Welcome, ${user.name}`, "success") },
    );
  };

  const submitError = register.error instanceof ApiRequestError ? register.error : null;
  const loginHref =
    typeof query.redirect === "string" ? `/login?redirect=${encodeURIComponent(query.redirect)}` : "/login";

  return (
    <AuthCard title="Create an account" subtitle="Order fresh dairy and track your orders.">
      <form noValidate onSubmit={handleSubmit}>
        <Stack spacing={2}>
          {submitError && <Alert severity="error">{submitError.message}</Alert>}
          <TextField
            label="Full name"
            autoComplete="name"
            required
            autoFocus
            value={form.name}
            onChange={handleChange("name")}
            error={!!errors.name}
            helperText={errors.name}
            slotProps={{ htmlInput: { maxLength: 120 } }}
          />
          <TextField
            label="Email"
            type="email"
            autoComplete="email"
            required
            value={form.email}
            onChange={handleChange("email")}
            error={!!errors.email}
            helperText={errors.email}
            slotProps={{ htmlInput: { maxLength: 254 } }}
          />
          <TextField
            label="Password"
            type="password"
            autoComplete="new-password"
            required
            value={form.password}
            onChange={handleChange("password")}
            error={!!errors.password}
            helperText={errors.password ?? "At least 8 characters"}
            slotProps={{ htmlInput: { maxLength: 128 } }}
          />
          <Button type="submit" variant="contained" size="large" disabled={register.isPending}>
            {register.isPending ? "Creating account..." : "Create account"}
          </Button>
        </Stack>
      </form>
      <Typography variant="body2" color="text.secondary">
        Already have an account? <Link href={loginHref}>Sign in</Link>
      </Typography>
    </AuthCard>
  );
};
