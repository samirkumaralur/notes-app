import { useState } from "react";
import { Link as RouterLink } from "react-router-dom";
import {
  Box,
  Stack,
  TextField,
  Button,
  Link,
  Alert,
  Typography,
} from "@mui/material";
import ArrowBackIcon from "@mui/icons-material/ArrowBack";
import MarkEmailReadIcon from "@mui/icons-material/MarkEmailRead";
import api from "../api.js";
import AuthLayout from "../components/AuthLayout.jsx";

export default function ForgotPassword() {
  const [email, setEmail] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [sent, setSent] = useState(false);
  const [err, setErr] = useState("");

  const submit = async (e) => {
    e.preventDefault();
    setErr("");
    setSubmitting(true);
    try {
      await api.post("/api/auth/forgot-password", { email });
      setSent(true);
    } catch (e) {
      setErr(e.response?.data?.error || "Something went wrong. Try again.");
    } finally {
      setSubmitting(false);
    }
  };

  if (sent) {
    return (
      <AuthLayout title="Check your email">
        <Stack spacing={2} alignItems="flex-start">
          <Box sx={{ display: "flex", alignItems: "center", gap: 1.5, color: "success.main" }}>
            <MarkEmailReadIcon />
            <Typography variant="body1" fontWeight={600}>
              Reset link sent
            </Typography>
          </Box>
          <Typography variant="body2" color="text.secondary">
            If an account exists for <strong>{email}</strong>, we've sent a password reset
            link. The link expires in 1 hour.
          </Typography>
          <Typography variant="body2" color="text.secondary">
            Didn't get it? Check spam, or{" "}
            <Link component="button" type="button" onClick={() => setSent(false)}>
              try a different email
            </Link>
            .
          </Typography>
          <Button
            component={RouterLink}
            to="/login"
            startIcon={<ArrowBackIcon />}
            sx={{ mt: 1 }}
          >
            Back to sign in
          </Button>
        </Stack>
      </AuthLayout>
    );
  }

  return (
    <AuthLayout
      title="Forgot password?"
      subtitle="Enter your email and we'll send you a link to reset your password."
    >
      <Box component="form" onSubmit={submit} noValidate>
        <Stack spacing={2}>
          {err && <Alert severity="error">{err}</Alert>}
          <TextField
            label="Email"
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
            autoFocus
            autoComplete="email"
          />
          <Button type="submit" variant="contained" size="large" disabled={submitting}>
            {submitting ? "Sending…" : "Send reset link"}
          </Button>
          <Button component={RouterLink} to="/login" startIcon={<ArrowBackIcon />}>
            Back to sign in
          </Button>
        </Stack>
      </Box>
    </AuthLayout>
  );
}
