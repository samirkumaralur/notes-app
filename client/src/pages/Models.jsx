import { useEffect, useState } from "react";
import {
  Box, Typography, Tabs, Tab, Accordion, AccordionSummary, AccordionDetails,
  Chip, Stack, Link, Divider, Button, IconButton,
  CircularProgress, MenuItem, Menu, Alert, Tooltip, LinearProgress,
  Table, TableHead, TableBody, TableRow, TableCell, TableContainer, Paper,
} from "@mui/material";
import EmojiObjectsOutlinedIcon from "@mui/icons-material/EmojiObjectsOutlined";
import BookmarksIcon from "@mui/icons-material/Bookmarks";
import KeyboardArrowDownIcon from "@mui/icons-material/KeyboardArrowDown";
import DeleteOutlineIcon from "@mui/icons-material/DeleteOutlined";
import ExpandMoreIcon from "@mui/icons-material/ExpandMore";
import OpenInNewIcon from "@mui/icons-material/OpenInNew";
import ContentCopyIcon from "@mui/icons-material/ContentCopy";
import CheckIcon from "@mui/icons-material/Check";
import HubIcon from "@mui/icons-material/Hub";
import CloudDownloadIcon from "@mui/icons-material/CloudDownload";
import BookmarkAddIcon from "@mui/icons-material/BookmarkAdd";
import { Link as RouterLink } from "react-router-dom";
import api from "../api.js";
import { CATALOG as DEFAULT_CATALOG } from "../data/modelCatalog.js";

function CodeBlock({ code, language = "" }) {
  const [copied, setCopied] = useState(false);
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(code);
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    } catch {
      /* clipboard blocked — ignore */
    }
  };
  return (
    <Box
      sx={{
        position: "relative",
        my: 1.5,
        borderRadius: 1.5,
        overflow: "hidden",
        border: "1px solid #1f2630",
      }}
    >
      <Box
        component="pre"
        sx={{
          m: 0,
          p: 2,
          bgcolor: "#0d1117",
          color: "#e6edf3",
          fontFamily: '"SF Mono", Menlo, Consolas, monospace',
          fontSize: 13,
          lineHeight: 1.55,
          overflowX: "auto",
          whiteSpace: "pre",
        }}
      >
        <code>{code}</code>
      </Box>
      <Button
        size="small"
        onClick={copy}
        startIcon={copied ? <CheckIcon sx={{ fontSize: 14 }} /> : <ContentCopyIcon sx={{ fontSize: 14 }} />}
        sx={{
          position: "absolute",
          top: 6,
          right: 6,
          color: copied ? "#fff" : "#c9d1d9",
          bgcolor: copied ? "#2ea043" : "rgba(255,255,255,0.08)",
          border: "1px solid rgba(255,255,255,0.15)",
          fontSize: 11,
          textTransform: "none",
          minWidth: 0,
          px: 1,
          "&:hover": { bgcolor: copied ? "#2ea043" : "rgba(255,255,255,0.15)" },
        }}
      >
        {copied ? "Copied!" : "Copy"}
      </Button>
      {language && (
        <Box
          sx={{
            position: "absolute",
            bottom: 6,
            right: 10,
            color: "#6e7681",
            fontSize: 10,
            textTransform: "uppercase",
            letterSpacing: 0.05,
          }}
        >
          {language}
        </Box>
      )}
    </Box>
  );
}

// Render a chunk of markdown-ish text. Handles:
//   ## Heading      -> h6
//   ```...```       -> CodeBlock with copy button
//   - bullet        -> li
//   **bold**        -> bold inline
//   Everything else -> paragraph
function MarkdownLite({ text }) {
  const blocks = [];
  const lines = text.split("\n");
  let i = 0;
  let key = 0;

  while (i < lines.length) {
    const line = lines[i];

    // Code fence
    if (line.startsWith("```")) {
      const lang = line.slice(3).trim();
      const code = [];
      i++;
      while (i < lines.length && !lines[i].startsWith("```")) {
        code.push(lines[i]);
        i++;
      }
      i++; // skip closing fence
      blocks.push(<CodeBlock key={key++} code={code.join("\n")} language={lang} />);
      continue;
    }

    // Heading
    if (line.startsWith("## ")) {
      blocks.push(
        <Typography
          key={key++}
          sx={{ mt: 2, mb: 1, fontWeight: 600, fontSize: 14, color: "#1c1917" }}
        >
          {line.slice(3)}
        </Typography>
      );
      i++;
      continue;
    }

    // Bullet list
    if (line.trimStart().startsWith("- ")) {
      const items = [];
      while (i < lines.length && lines[i].trimStart().startsWith("- ")) {
        items.push(lines[i].trimStart().slice(2));
        i++;
      }
      blocks.push(
        <Box key={key++} component="ul" sx={{ pl: 3, my: 0.5 }}>
          {items.map((t, idx) => (
            <Box key={idx} component="li" sx={{ fontSize: 13.5, color: "#44403c", lineHeight: 1.6 }}>
              {renderInline(t)}
            </Box>
          ))}
        </Box>
      );
      continue;
    }

    // Blank line
    if (line.trim() === "") {
      i++;
      continue;
    }

    // Paragraph (collect consecutive non-empty, non-special lines)
    const para = [];
    while (
      i < lines.length &&
      lines[i].trim() !== "" &&
      !lines[i].startsWith("## ") &&
      !lines[i].startsWith("```") &&
      !lines[i].trimStart().startsWith("- ")
    ) {
      para.push(lines[i]);
      i++;
    }
    blocks.push(
      <Typography
        key={key++}
        sx={{ fontSize: 14, color: "#44403c", lineHeight: 1.65, mb: 1 }}
      >
        {renderInline(para.join(" "))}
      </Typography>
    );
  }
  return <>{blocks}</>;
}

// Render **bold** and `inline code` inside a string.
function renderInline(s) {
  const parts = [];
  const regex = /(\*\*[^*]+\*\*|`[^`]+`)/g;
  let last = 0;
  let m;
  let k = 0;
  while ((m = regex.exec(s)) !== null) {
    if (m.index > last) parts.push(s.slice(last, m.index));
    const tok = m[0];
    if (tok.startsWith("**")) {
      parts.push(
        <Box key={k++} component="strong" sx={{ fontWeight: 600, color: "#1c1917" }}>
          {tok.slice(2, -2)}
        </Box>
      );
    } else {
      parts.push(
        <Box
          key={k++}
          component="code"
          sx={{
            bgcolor: "#f1f3f5",
            px: 0.6,
            py: 0.1,
            borderRadius: 0.5,
            fontSize: "0.85em",
            fontFamily: '"SF Mono", Menlo, Consolas, monospace',
          }}
        >
          {tok.slice(1, -1)}
        </Box>
      );
    }
    last = m.index + tok.length;
  }
  if (last < s.length) parts.push(s.slice(last));
  return parts;
}

function KidCallout({ text }) {
  if (!text) return null;
  return (
    <Box
      sx={{
        mt: 2,
        p: 2,
        borderRadius: 2,
        bgcolor: "#fef9c3",       // warm amber — distinctly different from the indigo body
        border: "1px solid #fde68a",
        display: "flex",
        gap: 1.5,
        alignItems: "flex-start",
      }}
    >
      <EmojiObjectsOutlinedIcon sx={{ color: "#a16207", fontSize: 22, mt: 0.25 }} />
      <Box>
        <Typography
          sx={{
            fontSize: 12,
            fontWeight: 600,
            color: "#a16207",
            textTransform: "uppercase",
            letterSpacing: 0.05,
            mb: 0.5,
          }}
        >
          Explain it like I'm twelve
        </Typography>
        <Typography sx={{ fontSize: 14.5, color: "#713f12", lineHeight: 1.6 }}>
          {text}
        </Typography>
      </Box>
    </Box>
  );
}

function ComparisonTable({ rows, thisModelName }) {
  if (!Array.isArray(rows) || rows.length === 0) return null;
  return (
    <TableContainer
      component={Paper}
      variant="outlined"
      sx={{ borderRadius: 2, mt: 1, mb: 1 }}
    >
      <Table size="small">
        <TableHead>
          <TableRow sx={{ bgcolor: "#f7f8fa" }}>
            <TableCell sx={{ fontWeight: 600, fontSize: 12.5, color: "#1c1917" }}>Model</TableCell>
            <TableCell sx={{ fontWeight: 600, fontSize: 12.5, color: "#1c1917" }}>Strengths</TableCell>
            <TableCell sx={{ fontWeight: 600, fontSize: 12.5, color: "#1c1917" }}>Weak spots</TableCell>
            <TableCell sx={{ fontWeight: 600, fontSize: 12.5, color: "#1c1917" }}>Best for</TableCell>
          </TableRow>
        </TableHead>
        <TableBody>
          {rows.map((r, i) => {
            const isThis = r.name && thisModelName && r.name.toLowerCase().includes(thisModelName.toLowerCase().split(" ")[0]);
            return (
              <TableRow
                key={i}
                sx={{
                  bgcolor: isThis ? "rgba(79, 70, 229, 0.04)" : "inherit",
                  "&:last-child td": { borderBottom: 0 },
                }}
              >
                <TableCell sx={{ fontSize: 13, fontWeight: isThis ? 600 : 500, color: isThis ? "#4f46e5" : "#1c1917", verticalAlign: "top" }}>
                  {r.name}
                  {isThis && (
                    <Chip
                      label="this one"
                      size="small"
                      sx={{ ml: 0.75, height: 16, fontSize: 10, bgcolor: "#4f46e5", color: "white" }}
                    />
                  )}
                </TableCell>
                <TableCell sx={{ fontSize: 13, color: "#44403c", verticalAlign: "top" }}>{r.strengths}</TableCell>
                <TableCell sx={{ fontSize: 13, color: "#44403c", verticalAlign: "top" }}>{r.weak_spots}</TableCell>
                <TableCell sx={{ fontSize: 13, color: "#44403c", verticalAlign: "top" }}>{r.best_for}</TableCell>
              </TableRow>
            );
          })}
        </TableBody>
      </Table>
    </TableContainer>
  );
}

function ModelCard({ model, defaultExpanded }) {
  return (
    <Accordion
      defaultExpanded={defaultExpanded}
      disableGutters
      elevation={0}
      sx={{
        border: "1px solid #e7e5e4",
        borderRadius: 2,
        mb: 1.5,
        "&:before": { display: "none" },
        "&.Mui-expanded": { borderColor: "#4f46e5" },
      }}
    >
      <AccordionSummary expandIcon={<ExpandMoreIcon />} sx={{ px: 2.5 }}>
        <Box sx={{ flex: 1 }}>
          <Stack direction="row" spacing={1} alignItems="center" sx={{ mb: 0.5 }}>
            <Typography sx={{ fontWeight: 600, fontSize: "1.05rem", color: "#1c1917" }}>
              {model.name}
            </Typography>
            <Chip
              label={model.org}
              size="small"
              sx={{ height: 20, fontSize: 11, bgcolor: "rgba(79, 70, 229, 0.08)", color: "#4f46e5" }}
            />
            <Chip
              label={model.params}
              size="small"
              variant="outlined"
              sx={{ height: 20, fontSize: 11 }}
            />
            <Chip
              label={model.license}
              size="small"
              variant="outlined"
              sx={{ height: 20, fontSize: 11, color: "#16a34a", borderColor: "#16a34a" }}
            />
          </Stack>
          <Typography sx={{ fontSize: 13.5, color: "#57534e", lineHeight: 1.5 }}>
            {model.tagline}
          </Typography>
        </Box>
      </AccordionSummary>
      <AccordionDetails sx={{ px: 2.5, pt: 0 }}>
        <Link
          href={model.link}
          target="_blank"
          rel="noopener noreferrer"
          sx={{ fontSize: 13, color: "#4f46e5", display: "inline-flex", alignItems: "center", gap: 0.5, mb: 1 }}
        >
          View on Hugging Face <OpenInNewIcon sx={{ fontSize: 13 }} />
        </Link>

        {/* Friendly amber callout — kid-level explanation. Always at the top so the
            first thing a new reader sees is plain English. Renders nothing when missing. */}
        <KidCallout text={model.kid_explanation} />

        {model.usage && (
          <Section title="What it does (plain English)">
            <MarkdownLite text={model.usage} />
          </Section>
        )}

        <Section title="How it compares to similar models">
          {Array.isArray(model.comparison) && model.comparison.length > 0 ? (
            <ComparisonTable rows={model.comparison} thisModelName={model.name} />
          ) : (
            <Box
              sx={{
                p: 2,
                borderRadius: 1.5,
                bgcolor: "#fff7ed",
                border: "1px dashed #fdba74",
                fontSize: 13,
                color: "#9a3412",
              }}
            >
              No comparison table on this card — it was generated before this section
              existed. Click <strong>Fetch now</strong> at the top of the page to get a fresh
              catalog where every model has a comparison.
            </Box>
          )}
        </Section>

        {model.setup && (
          <Section title="Setup on your system">
            <MarkdownLite text={model.setup} />
          </Section>
        )}

        {model.problem && (
          <Section title="A story where this model shines">
            <MarkdownLite text={model.problem} />
          </Section>
        )}

        {model.code && (
          <Section title="Copy-paste solution (with comments explaining each line)">
            <CodeBlock code={model.code} language="python" />
          </Section>
        )}
      </AccordionDetails>
    </Accordion>
  );
}

function Section({ title, children }) {
  return (
    <Box sx={{ mt: 2 }}>
      <Divider sx={{ my: 1.5 }} />
      <Typography
        sx={{
          fontFamily: '"Fraunces", serif',
          fontSize: 16,
          fontWeight: 600,
          color: "#4f46e5",
          mb: 1,
          letterSpacing: "-0.01em",
        }}
      >
        {title}
      </Typography>
      {children}
    </Box>
  );
}

// Reusable renderer — used by both the live Models page and the Snapshot view.
export function CatalogView({ catalog }) {
  const categories = Object.keys(catalog);
  const [tab, setTab] = useState(0);
  const safeTab = Math.min(tab, categories.length - 1);
  const active = catalog[categories[safeTab]];

  return (
    <>
      <Tabs
        value={safeTab}
        onChange={(_, v) => setTab(v)}
        variant="scrollable"
        scrollButtons="auto"
        allowScrollButtonsMobile
        sx={{
          mb: 3,
          borderBottom: "1px solid #e7e5e4",
          "& .MuiTab-root": { textTransform: "none", fontWeight: 500, fontSize: 14 },
        }}
      >
        {categories.map((c) => (
          <Tab key={c} label={catalog[c].label} />
        ))}
      </Tabs>

      {active?.description && (
        <Typography sx={{ color: "#78716c", mb: 2.5, fontSize: 13.5 }}>
          {active.description}
        </Typography>
      )}

      {active?.models?.map((m, idx) => (
        <ModelCard key={m.id || m.name || idx} model={m} defaultExpanded={idx === 0} />
      ))}
    </>
  );
}

export default function Models() {
  const [catalog, setCatalog] = useState(DEFAULT_CATALOG);
  const [source, setSource] = useState("curated"); // 'curated' | 'fetched'
  const [meta, setMeta] = useState(null);

  const period = "week"; // fixed — week window only
  const [fetching, setFetching] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const [snapshots, setSnapshots] = useState([]);
  const [snapshotsLoaded, setSnapshotsLoaded] = useState(false);
  const [menuAnchor, setMenuAnchor] = useState(null);
  const menuOpen = Boolean(menuAnchor);

  // Live streaming progress during a fetch.
  // stage: 'idle' | 'radar' | 'candidates' | 'claude' | 'done'
  const [progress, setProgress] = useState({
    stage: "idle",
    radarTotal: 0,
    radarOk: 0,
    radarFailed: 0,
    recentSources: [], // newest first, last 5
    candidates: null,  // {chat, voice, video, ...}
    skippedAlreadySaved: 0,
    claudeTokens: null, // {input, output}
  });

  async function loadSnapshots() {
    try {
      const { data } = await api.get("/api/models/snapshots");
      setSnapshots(data.snapshots || []);
    } catch (e) {
      // non-fatal — dropdown just stays empty
      console.warn("Failed to load snapshots:", e.message);
    } finally {
      setSnapshotsLoaded(true);
    }
  }

  async function deleteSnapshot(snap, ev) {
    ev?.stopPropagation();
    ev?.preventDefault();
    if (!window.confirm(`Delete snapshot "${snap.title}"? This cannot be undone.`)) return;
    try {
      await api.delete(`/api/models/snapshots/${snap.id}`);
      await loadSnapshots();
    } catch (e) {
      setError(`Failed to delete snapshot: ${e.response?.data?.error || e.message}`);
    }
  }

  useEffect(() => { loadSnapshots(); }, []);

  async function fetchNow() {
    setFetching(true);
    setError("");
    setProgress({
      stage: "radar",
      radarTotal: 0,
      radarOk: 0,
      radarFailed: 0,
      recentSources: [],
      candidates: null,
      claudeTokens: null,
    });

    try {
      // Use raw fetch to consume the NDJSON stream — axios doesn't expose chunked bodies cleanly.
      const token = localStorage.getItem("token");
      const baseURL = import.meta.env.VITE_API_URL || "";
      const res = await fetch(`${baseURL}/api/models/generate`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        body: JSON.stringify({ period }),
      });
      if (!res.ok && res.status !== 200) {
        throw new Error(`HTTP ${res.status}`);
      }

      const reader = res.body.getReader();
      const decoder = new TextDecoder();
      let buffer = "";

      while (true) {
        const { value, done } = await reader.read();
        if (done) break;
        buffer += decoder.decode(value, { stream: true });

        let nl;
        while ((nl = buffer.indexOf("\n")) !== -1) {
          const line = buffer.slice(0, nl).trim();
          buffer = buffer.slice(nl + 1);
          if (!line) continue;

          let event;
          try { event = JSON.parse(line); } catch { continue; }
          handleProgressEvent(event);
        }
      }
    } catch (e) {
      setError(e.message);
      setProgress((p) => ({ ...p, stage: "idle" }));
    } finally {
      setFetching(false);
    }
  }

  function handleProgressEvent(event) {
    switch (event.type) {
      case "radar_start":
        setProgress((p) => ({ ...p, stage: "radar", radarTotal: event.total }));
        break;
      case "source":
        setProgress((p) => ({
          ...p,
          radarOk: event.ok ?? p.radarOk,
          radarFailed: event.failed ?? p.radarFailed,
          recentSources: [
            { name: event.name, status: event.status, items: event.items, error: event.error },
            ...p.recentSources,
          ].slice(0, 5),
        }));
        break;
      case "radar_done":
        // radar phase complete, brief pause before candidates phase starts
        break;
      case "already_saved":
        setProgress((p) => ({ ...p, skippedAlreadySaved: event.total || 0 }));
        break;
      case "candidates": {
        // Capture all numeric category counts dynamically — future categories
        // just appear without code changes.
        const cats = {};
        for (const [k, v] of Object.entries(event)) {
          if (k !== "type" && k !== "total" && typeof v === "number") cats[k] = v;
        }
        setProgress((p) => ({ ...p, stage: "candidates", candidates: cats }));
        break;
      }
      case "claude_start":
        setProgress((p) => ({ ...p, stage: "claude", claudeChars: 0 }));
        break;
      case "claude_progress":
        setProgress((p) => ({ ...p, claudeChars: event.chars }));
        break;
      case "claude_done":
        setProgress((p) => ({
          ...p,
          claudeTokens: { input: event.input_tokens, output: event.output_tokens },
        }));
        break;
      case "done":
        setCatalog(event.catalog);
        setMeta(event.meta);
        setSource("fetched");
        setProgress((p) => ({ ...p, stage: "done" }));
        break;
      case "error":
        setError(event.message);
        setProgress((p) => ({ ...p, stage: "idle" }));
        break;
      case "heartbeat":
      default:
        // ignore
        break;
    }
  }

  async function saveNow() {
    setSaving(true);
    setError("");
    try {
      const stamp = new Date().toLocaleString();
      const { data } = await api.post("/api/models/snapshots", {
        title: `Week of ${stamp}`,
        period,
        catalog,
      });
      await loadSnapshots();
      // Surface success briefly via the error/info alert slot (cleared on next action)
      setError(`Saved as snapshot #${data.id}. Open it from the dropdown above or via the link.`);
    } catch (e) {
      setError(e.response?.data?.error || e.message);
    } finally {
      setSaving(false);
    }
  }

  return (
    <Box sx={{ maxWidth: 980, mx: "auto" }}>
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
          Top open-source LLMs
        </Typography>
      </Stack>
      <Typography sx={{ color: "#57534e", mb: 3, fontSize: 14 }}>
        Fetch all recent open-source AI model releases on demand, then save the result
        as a permanent dated page you can revisit any time.
      </Typography>

      {/* Controls */}
      <Stack
        direction={{ xs: "column", sm: "row" }}
        spacing={1.5}
        alignItems={{ xs: "stretch", sm: "center" }}
        sx={{
          mb: 2,
          p: 1.5,
          border: "1px solid #e7e5e4",
          borderRadius: 2,
          bgcolor: "rgba(79, 70, 229, 0.02)",
        }}
      >
        <Chip
          size="small"
          label="Last 7 days"
          sx={{ bgcolor: "rgba(79, 70, 229, 0.08)", color: "#4f46e5", fontWeight: 500, fontSize: 12 }}
        />

        <Tooltip title="Fetches live data from HuggingFace + GitHub + RSS, then Claude curates all real model releases from the last 7 days (~60-90s, ~$0.50-1.00 per fetch)">
          <span>
            <Button
              variant="contained"
              size="small"
              onClick={fetchNow}
              disabled={fetching}
              startIcon={fetching ? <CircularProgress size={14} color="inherit" /> : <CloudDownloadIcon />}
            >
              {fetching ? "Fetching…" : "Fetch now"}
            </Button>
          </span>
        </Tooltip>

        <Tooltip title={source === "fetched" ? "Save this fetched catalog as a dated page" : "Fetch first, then save"}>
          <span>
            <Button
              variant="outlined"
              size="small"
              onClick={saveNow}
              disabled={saving || source !== "fetched"}
              startIcon={saving ? <CircularProgress size={14} color="inherit" /> : <BookmarkAddIcon />}
            >
              {saving ? "Saving…" : "Save now"}
            </Button>
          </span>
        </Tooltip>

        <Box sx={{ flexGrow: 1 }} />

        <Button
          variant="outlined"
          size="small"
          startIcon={<BookmarksIcon />}
          endIcon={<KeyboardArrowDownIcon />}
          onClick={(e) => setMenuAnchor(e.currentTarget)}
          disabled={!snapshots.length}
          sx={{ textTransform: "none", minWidth: 180, justifyContent: "space-between" }}
        >
          {snapshots.length
            ? `Saved snapshots (${snapshots.length})`
            : snapshotsLoaded
            ? "No saved snapshots"
            : "Loading…"}
        </Button>
        <Menu
          anchorEl={menuAnchor}
          open={menuOpen}
          onClose={() => setMenuAnchor(null)}
          anchorOrigin={{ vertical: "bottom", horizontal: "right" }}
          transformOrigin={{ vertical: "top", horizontal: "right" }}
          PaperProps={{ sx: { mt: 0.5, minWidth: 280, maxHeight: 400 } }}
        >
          {snapshots.map((s) => (
            <MenuItem
              key={s.id}
              component={RouterLink}
              to={`/models/snapshots/${s.id}`}
              onClick={() => setMenuAnchor(null)}
              sx={{
                py: 1,
                alignItems: "flex-start",
                pr: 1,                  // tighten right padding so the icon sits closer
                gap: 1,
                display: "flex",
                justifyContent: "space-between",
              }}
            >
              <Box sx={{ fontSize: 13, flexGrow: 1, minWidth: 0 }}>
                <Box sx={{ fontWeight: 500, color: "#1c1917" }}>{s.title}</Box>
                <Box sx={{ fontSize: 11, color: "#78716c", mt: 0.25 }}>
                  #{s.id} · {s.period} · {new Date(s.created_at).toLocaleString()}
                </Box>
              </Box>
              <Tooltip title="Delete snapshot">
                <IconButton
                  size="small"
                  onClick={(ev) => deleteSnapshot(s, ev)}
                  sx={{
                    color: "#a8a29e",
                    "&:hover": { color: "#dc2626", bgcolor: "rgba(220, 38, 38, 0.08)" },
                  }}
                >
                  <DeleteOutlineIcon sx={{ fontSize: 18 }} />
                </IconButton>
              </Tooltip>
            </MenuItem>
          ))}
        </Menu>
      </Stack>

      {/* Source badge */}
      <Stack direction="row" alignItems="center" spacing={1.5} sx={{ mb: 2 }}>
        <Chip
          size="small"
          label={
            source === "curated"
              ? "Showing curated default (click Fetch now for fresh data)"
              : `Live · last 7 days · generated ${
                  meta?.generated_at ? new Date(meta.generated_at).toLocaleString() : ""
                }`
          }
          sx={{
            bgcolor: source === "curated" ? "#f5f5f4" : "rgba(79, 70, 229, 0.08)",
            color: source === "curated" ? "#57534e" : "#4f46e5",
            fontSize: 11,
          }}
        />
        {meta?.radar && (
          <Typography sx={{ fontSize: 11, color: "#a8a29e" }}>
            Live radar: {meta.radar.sources_ok}/{meta.radar.sources_total} sources ·
            {" "}candidates {Object.entries(meta.radar.candidates).map(([k, v]) => `${k}=${v}`).join(" ")}
            {meta.radar.skipped_already_saved ? ` · ${meta.radar.skipped_already_saved} skipped (already saved)` : ""}
            {meta.output_tokens ? ` · ${meta.output_tokens.toLocaleString()} out tok` : ""}
          </Typography>
        )}
      </Stack>

      {error && (
        <Alert
          severity={error.startsWith("Saved as snapshot") ? "success" : "error"}
          sx={{ mb: 2 }}
          onClose={() => setError("")}
        >
          {error}
        </Alert>
      )}

      {fetching && <ProgressPanel progress={progress} />}

      <CatalogView catalog={catalog} />
    </Box>
  );
}

function ProgressPanel({ progress }) {
  const { stage, radarTotal, radarOk, radarFailed, recentSources, candidates, claudeTokens } = progress;
  const radarDone = radarOk + radarFailed;
  const radarPct = radarTotal ? Math.round((radarDone / radarTotal) * 100) : 0;

  const stages = [
    { id: "radar", label: "Polling live sources" },
    { id: "candidates", label: "Categorising candidates" },
    { id: "claude", label: "Claude curating models per category" },
    { id: "done", label: "Done" },
  ];
  const currentIndex = stages.findIndex((s) => s.id === stage);

  return (
    <Box
      sx={{
        mb: 3,
        p: 2.5,
        border: "1px solid #4f46e5",
        borderRadius: 2,
        bgcolor: "rgba(79, 70, 229, 0.04)",
      }}
    >
      {/* Stage stepper */}
      <Stack direction="row" alignItems="center" spacing={1.5} sx={{ mb: 2, flexWrap: "wrap", rowGap: 1 }}>
        {stages.map((s, i) => (
          <Chip
            key={s.id}
            size="small"
            label={`${i + 1}. ${s.label}`}
            icon={
              i < currentIndex
                ? <CheckIcon sx={{ fontSize: 14 }} />
                : i === currentIndex
                ? <CircularProgress size={12} thickness={6} sx={{ ml: "6px !important" }} />
                : undefined
            }
            sx={{
              bgcolor: i < currentIndex
                ? "rgba(34, 197, 94, 0.12)"
                : i === currentIndex
                ? "rgba(79, 70, 229, 0.15)"
                : "#f5f5f4",
              color: i < currentIndex
                ? "#15803d"
                : i === currentIndex
                ? "#4f46e5"
                : "#a8a29e",
              fontWeight: i === currentIndex ? 600 : 500,
              fontSize: 11.5,
            }}
          />
        ))}
      </Stack>

      {/* Radar stage detail */}
      {stage === "radar" && (
        <>
          <Stack direction="row" alignItems="center" spacing={2} sx={{ mb: 1 }}>
            <Typography sx={{ fontSize: 13, fontWeight: 500, color: "#1c1917" }}>
              Sources polled: {radarDone} / {radarTotal || "?"}
            </Typography>
            <Typography sx={{ fontSize: 12, color: "#16a34a" }}>{radarOk} ok</Typography>
            {radarFailed > 0 && (
              <Typography sx={{ fontSize: 12, color: "#dc2626" }}>{radarFailed} failed</Typography>
            )}
          </Stack>
          <LinearProgress
            variant={radarTotal ? "determinate" : "indeterminate"}
            value={radarPct}
            sx={{ mb: 1.5, height: 6, borderRadius: 1 }}
          />
          {recentSources.length > 0 && (
            <Box>
              <Typography sx={{ fontSize: 11, color: "#78716c", mb: 0.5, textTransform: "uppercase", letterSpacing: 0.05 }}>
                Latest
              </Typography>
              {recentSources.map((s, i) => (
                <Typography
                  key={i}
                  sx={{
                    fontSize: 12,
                    fontFamily: '"SF Mono", Menlo, monospace',
                    color: s.status === "ok" ? "#44403c" : "#dc2626",
                    lineHeight: 1.6,
                  }}
                >
                  {s.status === "ok" ? "✓" : "✗"} {s.name}
                  {s.status === "ok" ? ` — ${s.items} items` : ` — ${s.error || "failed"}`}
                </Typography>
              ))}
            </Box>
          )}
        </>
      )}

      {/* Already-saved dedup notice */}
      {progress.skippedAlreadySaved > 0 && (
        <Box sx={{ mb: 1.5, fontSize: 12.5, color: "#15803d" }}>
          ✓ {progress.skippedAlreadySaved} model{progress.skippedAlreadySaved === 1 ? "" : "s"} already saved
          in prior snapshots — skipped to avoid duplicate work.
        </Box>
      )}

      {/* Candidates stage detail */}
      {(stage === "candidates" || stage === "claude" || stage === "done") && candidates && (
        <Stack direction="row" spacing={1} sx={{ mb: stage === "candidates" ? 0 : 1.5, flexWrap: "wrap", rowGap: 1 }}>
          <Typography sx={{ fontSize: 13, fontWeight: 500, color: "#1c1917", mr: 1 }}>
            New candidates this fetch:
          </Typography>
          {Object.entries(candidates).map(([cat, n]) => (
            <Chip
              key={cat}
              size="small"
              label={`${cat}: ${n}`}
              variant="outlined"
              sx={{ fontSize: 11 }}
            />
          ))}
        </Stack>
      )}

      {/* Claude stage detail */}
      {(stage === "claude" || stage === "done") && (
        <Box>
          <Stack direction="row" alignItems="center" spacing={1.5} sx={{ mb: 0.5 }}>
            <Typography sx={{ fontSize: 13, fontWeight: 500, color: "#1c1917" }}>
              {stage === "claude"
                ? "Claude is generating the catalog…"
                : "Claude finished — rendering results"}
            </Typography>
            {progress.claudeChars > 0 && stage === "claude" && (
              <Typography sx={{ fontSize: 11, color: "#4f46e5", fontFamily: "monospace" }}>
                {progress.claudeChars.toLocaleString()} chars streamed
              </Typography>
            )}
            {claudeTokens?.output && (
              <Typography sx={{ fontSize: 11, color: "#78716c" }}>
                {claudeTokens.input?.toLocaleString()} in · {claudeTokens.output.toLocaleString()} out tokens
              </Typography>
            )}
          </Stack>
          {stage === "claude" && (
            <LinearProgress variant="indeterminate" sx={{ height: 6, borderRadius: 1 }} />
          )}
        </Box>
      )}
    </Box>
  );
}
