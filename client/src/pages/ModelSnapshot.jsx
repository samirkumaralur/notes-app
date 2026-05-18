import { useEffect, useState } from "react";
import { useParams, Link as RouterLink, useNavigate } from "react-router-dom";
import { Box, Typography, Stack, Chip, CircularProgress, Alert, Button } from "@mui/material";
import HubIcon from "@mui/icons-material/Hub";
import ArrowBackIcon from "@mui/icons-material/ArrowBack";
import DeleteOutlineIcon from "@mui/icons-material/DeleteOutlined";
import api from "../api.js";
import { CatalogView } from "./Models.jsx";

export default function ModelSnapshot() {
  const { id } = useParams();
  const nav = useNavigate();
  const [snap, setSnap] = useState(null);
  const [loading, setLoading] = useState(true);
  const [deleting, setDeleting] = useState(false);
  const [error, setError] = useState("");

  async function handleDelete() {
    if (!window.confirm(`Delete snapshot "${snap?.title || `#${id}`}"? This cannot be undone.`)) return;
    setDeleting(true);
    setError("");
    try {
      await api.delete(`/api/models/snapshots/${id}`);
      nav("/models", { replace: true });
    } catch (e) {
      setError(`Failed to delete: ${e.response?.data?.error || e.message}`);
      setDeleting(false);
    }
  }

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setError("");
    api
      .get(`/api/models/snapshots/${id}`)
      .then(({ data }) => { if (!cancelled) setSnap(data); })
      .catch((e) => {
        if (!cancelled) setError(e.response?.data?.error || e.message);
      })
      .finally(() => { if (!cancelled) setLoading(false); });
    return () => { cancelled = true; };
  }, [id]);

  return (
    <Box sx={{ maxWidth: 980, mx: "auto" }}>
      <Stack direction="row" alignItems="center" sx={{ mb: 2 }}>
        <Button
          component={RouterLink}
          to="/models"
          startIcon={<ArrowBackIcon />}
          size="small"
          sx={{ color: "#57534e", textTransform: "none" }}
        >
          Back to Models
        </Button>
        <Box sx={{ flexGrow: 1 }} />
        {snap && (
          <Button
            onClick={handleDelete}
            disabled={deleting}
            startIcon={deleting ? <CircularProgress size={14} color="inherit" /> : <DeleteOutlineIcon />}
            size="small"
            color="error"
            variant="outlined"
            sx={{ textTransform: "none" }}
          >
            {deleting ? "Deleting…" : "Delete snapshot"}
          </Button>
        )}
      </Stack>

      <Stack direction="row" alignItems="center" spacing={1.5} sx={{ mb: 1 }}>
        <HubIcon sx={{ color: "#4f46e5" }} />
        <Typography
          sx={{
            fontFamily: '"Fraunces", serif',
            fontSize: "2rem",
            fontWeight: 600,
            letterSpacing: "-0.02em",
            color: "#1c1917",
          }}
        >
          {snap?.title || "Snapshot"}
        </Typography>
      </Stack>

      {snap && (
        <Stack direction="row" spacing={1} sx={{ mb: 3 }}>
          <Chip
            size="small"
            label={`#${snap.id}`}
            sx={{ bgcolor: "rgba(79, 70, 229, 0.08)", color: "#4f46e5", fontSize: 11 }}
          />
          <Chip size="small" label={snap.period} variant="outlined" sx={{ fontSize: 11 }} />
          <Chip
            size="small"
            label={`Saved ${new Date(snap.created_at).toLocaleString()}`}
            variant="outlined"
            sx={{ fontSize: 11 }}
          />
        </Stack>
      )}

      {loading && (
        <Box sx={{ textAlign: "center", py: 8 }}>
          <CircularProgress />
        </Box>
      )}

      {error && <Alert severity="error">{error}</Alert>}

      {snap?.catalog && <CatalogView catalog={snap.catalog} />}
    </Box>
  );
}
