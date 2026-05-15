import { useState } from "react";
import { useNavigate, useSearchParams, Link as RouterLink } from "react-router-dom";
import {
  Box,
  Stack,
  TextField,
  Button,
  Link,
  Alert,
  InputAdornment,
  IconButton,
  Typography,
} from "@mui/material";
import Visibility from "@mui/icons-material/Visibility";
import VisibilityOff from "@mui/icons-material/VisibilityOff";
import api from "../api.js";
import { useToast } from "../context/ToastContext.jsx";
import AuthLayout from "../components/AuthLayout.jsx";

export default function ResetPassword() {
  const [params] = useSearchParams();
  const token = params.get("token") || "";
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [showPw, setShowPw] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [err, setErr] = useState("");
  const toast = useToast();
  const nav = useNavigate();

  if (!token) {
    return (
      <AuthLayout title="Invalid link">
        <Stack spacing={2}>
          <Alert severity="error">This reset link is missing a token.</Alert>
          <Typography variant="body2" color="text.secondary">
            Request a new link from the forgot password page.
          </Typography>
          <Button component={RouterLink} to="/forgot-password" variant="contained">
            Request new link
          </Button>
        </Stack>
      </AuthLayout>
    );
  }

  const submit = async (e) => {
    e.preventDefault();
    setErr("");
    if (password !== confirm) {
      setErr("Passwords don't match.");
      return;
    }
    setSubmitting(true);
    try {
      await api.post("/api/auth/reset-password", { token, password });
      toast.success("Password updated. Please sign in.");
      nav("/login");
    } catch (e) {
      setErr(e.response?.data?.error || "Reset failed. The link may have expired.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AuthLayout
      title="Choose a new password"
      subtitle="Pick something secure — at least 6 characters."
    >
      <Box component="form" onSubmit={submit} noValidate>
        <Stack spacing={2}>
          {err && <Alert severity="error">{err}</Alert>}
          <TextField
            label="New password"
            type={showPw ? "text" : "password"}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
            autoFocus
            inputProps={{ minLength: 6 }}
            autoComplete="new-password"
            InputProps={{
              endAdornment: (
                <InputAdornment position="end">
                  <IconButton
                    edge="end"
                    size="small"
                    onClick={() => setShowPw((s) => !s)}
                    aria-label="toggle password visibility"
                  >
                    {showPw ? <VisibilityOff /> : <Visibility />}
                  </IconButton>
                </InputAdornment>
              ),
            }}
          />
          <TextField
            label="Confirm new password"
            type={showPw ? "text" : "password"}
            value={confirm}
            onChange={(e) => setConfirm(e.target.value)}
            required
            inputProps={{ minLength: 6 }}
            autoComplete="new-password"
          />
          <Button type="submit" variant="contained" size="large" disabled={submitting}>
            {submitting ? "Updating…" : "Update password"}
          </Button>
          <Box sx={{ textAlign: "center", fontSize: 14, color: "text.secondary" }}>
            <Link component={RouterLink} to="/login">
              Back to sign in
            </Link>
          </Box>
        </Stack>
      </Box>
    </AuthLayout>
  );
}
