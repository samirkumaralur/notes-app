import { Link as RouterLink } from "react-router-dom";
import {
  Box,
  Container,
  Typography,
  Button,
  Stack,
  Grid,
  Chip,
  Avatar,
} from "@mui/material";
import LockIcon from "@mui/icons-material/LockOutlined";
import BoltIcon from "@mui/icons-material/BoltOutlined";
import AttachFileIcon from "@mui/icons-material/AttachFileOutlined";
import SearchIcon from "@mui/icons-material/SearchOutlined";
import ArrowForwardIcon from "@mui/icons-material/ArrowForward";
import CheckIcon from "@mui/icons-material/Check";

export default function Landing() {
  return (
    <Box sx={{ overflowX: "hidden" }}>
      <Hero />
      <SocialProof />
      <Features />
      <Testimonial />
      <Pricing />
      <FinalCTA />
    </Box>
  );
}

function Hero() {
  return (
    <Box
      sx={{
        position: "relative",
        pt: { xs: 8, md: 14 },
        pb: { xs: 6, md: 10 },
        textAlign: "center",
        "&::before": {
          content: '""',
          position: "absolute",
          top: -50,
          left: "50%",
          transform: "translateX(-50%)",
          width: 1100,
          height: 700,
          background:
            "radial-gradient(ellipse at top, rgba(79, 70, 229, 0.08) 0%, rgba(194, 65, 12, 0.05) 35%, transparent 60%)",
          pointerEvents: "none",
          zIndex: 0,
        },
      }}
    >
      <Container maxWidth="md" sx={{ position: "relative", zIndex: 1 }}>
        <Chip
          label="Now in private beta"
          size="small"
          sx={{
            mb: 3,
            height: 28,
            bgcolor: "#ffffff",
            border: "1px solid rgba(79, 70, 229, 0.2)",
            color: "#4f46e5",
            fontWeight: 500,
            boxShadow: "0 1px 2px rgba(28,25,23,0.04)",
            "& .MuiChip-label": { px: 1.5, fontSize: 12 },
          }}
        />
        <Typography
          variant="h1"
          sx={{
            fontSize: { xs: "2.75rem", sm: "3.75rem", md: "4.5rem" },
            mb: 3,
            background:
              "linear-gradient(180deg, #1c1917 0%, #44403c 100%)",
            backgroundClip: "text",
            WebkitBackgroundClip: "text",
            WebkitTextFillColor: "transparent",
          }}
        >
          A notebook that{" "}
          <Box
            component="span"
            sx={{
              fontStyle: "italic",
              background: "linear-gradient(135deg, #4f46e5 0%, #c2410c 100%)",
              backgroundClip: "text",
              WebkitBackgroundClip: "text",
              WebkitTextFillColor: "transparent",
            }}
          >
            respects
          </Box>
          <br />
          your thinking.
        </Typography>
        <Typography
          sx={{
            fontSize: { xs: "1.0625rem", sm: "1.1875rem" },
            color: "#57534e",
            maxWidth: 560,
            mx: "auto",
            mb: 5,
            lineHeight: 1.6,
          }}
        >
          Capture ideas, paste screenshots, attach reference PDFs.
          Private by default, fast as native, beautiful as paper.
        </Typography>
        <Stack
          direction={{ xs: "column", sm: "row" }}
          spacing={1.5}
          justifyContent="center"
          alignItems="center"
        >
          <Button
            component={RouterLink}
            to="/register"
            variant="contained"
            size="large"
            endIcon={<ArrowForwardIcon />}
            sx={{ px: 3, py: 1.25 }}
          >
            Start writing — it's free
          </Button>
          <Button component={RouterLink} to="/login" variant="outlined" size="large">
            Sign in
          </Button>
        </Stack>
        <Typography
          variant="caption"
          sx={{ display: "block", mt: 2.5, color: "#a8a29e", fontSize: 12.5 }}
        >
          No credit card · No tracking · Yours forever
        </Typography>

        <Mockup />
      </Container>
    </Box>
  );
}

function Mockup() {
  return (
    <Box sx={{ mt: { xs: 7, md: 10 }, perspective: 1600 }}>
      <Box
        sx={{
          position: "relative",
          maxWidth: 920,
          mx: "auto",
          borderRadius: 4,
          overflow: "hidden",
          background: "#ffffff",
          border: "1px solid rgba(28, 25, 23, 0.06)",
          boxShadow:
            "0 60px 120px -30px rgba(28,25,23,0.18), 0 30px 60px -25px rgba(79,70,229,0.12), 0 0 0 1px rgba(28,25,23,0.04)",
          transform: { md: "rotateX(3deg) translateY(0)" },
          transformStyle: "preserve-3d",
        }}
      >
        <MockupTopBar />
        <Box sx={{ display: "flex", textAlign: "left", minHeight: 380 }}>
          <MockupSidebar />
          <MockupContent />
        </Box>
      </Box>
    </Box>
  );
}

function MockupTopBar() {
  return (
    <Box
      sx={{
        display: "flex",
        alignItems: "center",
        px: 2,
        py: 1.5,
        borderBottom: "1px solid rgba(28, 25, 23, 0.06)",
        background:
          "linear-gradient(180deg, rgba(250,248,244,0.6) 0%, transparent 100%)",
      }}
    >
      <Stack direction="row" spacing={0.75}>
        {["#fb7185", "#fbbf24", "#34d399"].map((c) => (
          <Box
            key={c}
            sx={{
              width: 12,
              height: 12,
              borderRadius: "50%",
              bgcolor: c,
              boxShadow: "inset 0 0 0 1px rgba(0,0,0,0.05)",
            }}
          />
        ))}
      </Stack>
      <Box
        sx={{
          flex: 1,
          textAlign: "center",
          color: "#a8a29e",
          fontSize: 12,
          fontFamily: '"Fraunces", serif',
          letterSpacing: "-0.01em",
        }}
      >
        numen.app · Q4 roadmap
      </Box>
    </Box>
  );
}

function MockupSidebar() {
  const items = [
    { title: "Q4 product roadmap", time: "now", active: true, hasAttach: true },
    { title: "Design review — Tuesday", time: "2h", hasAttach: true },
    { title: "Reading list", time: "yesterday" },
    { title: "Lisbon trip ideas", time: "3d", hasAttach: true },
    { title: "Late-night thoughts", time: "1w" },
  ];
  return (
    <Box
      sx={{
        width: 230,
        flexShrink: 0,
        borderRight: "1px solid rgba(28, 25, 23, 0.06)",
        py: 1.5,
        background: "rgba(250,248,244,0.5)",
        display: { xs: "none", sm: "block" },
      }}
    >
      <Box sx={{ display: "flex", alignItems: "center", gap: 1, px: 1.75, py: 0.75, mb: 1, mx: 1, borderRadius: 1.5, background: "#ffffff", border: "1px solid rgba(28,25,23,0.06)" }}>
        <SearchIcon sx={{ fontSize: 14, color: "#a8a29e" }} />
        <Typography sx={{ fontSize: 12, color: "#a8a29e" }}>Search</Typography>
      </Box>
      <Typography
        sx={{
          px: 2,
          fontSize: 10,
          fontWeight: 600,
          letterSpacing: "0.1em",
          color: "#a8a29e",
          mt: 1.5,
          mb: 0.5,
        }}
      >
        NOTES · 5
      </Typography>
      <Stack>
        {items.map((it, i) => (
          <Box
            key={i}
            sx={{
              px: 2,
              py: 1.25,
              borderLeft: it.active ? "2px solid #4f46e5" : "2px solid transparent",
              background: it.active ? "rgba(79, 70, 229, 0.05)" : "transparent",
            }}
          >
            <Typography
              sx={{
                fontSize: 13,
                fontWeight: it.active ? 600 : 500,
                color: it.active ? "#1c1917" : "#44403c",
                mb: 0.25,
              }}
            >
              {it.title}
            </Typography>
            <Box sx={{ display: "flex", alignItems: "center", gap: 0.75 }}>
              <Typography sx={{ fontSize: 11, color: "#a8a29e" }}>{it.time}</Typography>
              {it.hasAttach && (
                <AttachFileIcon sx={{ fontSize: 10, color: "#4f46e5" }} />
              )}
            </Box>
          </Box>
        ))}
      </Stack>
    </Box>
  );
}

function MockupContent() {
  return (
    <Box sx={{ flex: 1, p: { xs: 3, sm: 4 } }}>
      <Typography
        sx={{
          fontFamily: '"Fraunces", serif',
          fontSize: 26,
          fontWeight: 500,
          color: "#1c1917",
          mb: 0.5,
          letterSpacing: "-0.02em",
        }}
      >
        Q4 product roadmap
      </Typography>
      <Typography sx={{ fontSize: 12, color: "#a8a29e", mb: 3 }}>
        Updated 2 minutes ago
      </Typography>
      <Stack spacing={1.25}>
        {[
          { text: "Ship password reset flow this week", done: true },
          { text: "Validate onboarding copy with 5 beta users", done: false },
          { text: "Move analytics off vendor — privacy story matters", done: false },
          { text: "Pricing: keep free tier generous; one $5/mo plan", done: false },
        ].map((it, i) => (
          <Box
            key={i}
            sx={{
              display: "flex",
              alignItems: "flex-start",
              gap: 1.25,
              fontSize: 13.5,
              color: "#44403c",
            }}
          >
            <Box
              sx={{
                width: 15,
                height: 15,
                borderRadius: 0.6,
                border: "1.5px solid",
                borderColor: it.done ? "#4f46e5" : "#d6d3d1",
                background: it.done ? "#4f46e5" : "transparent",
                mt: 0.3,
                flexShrink: 0,
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
              }}
            >
              {it.done && <CheckIcon sx={{ fontSize: 11, color: "#fff" }} />}
            </Box>
            <Box
              sx={{
                textDecoration: it.done ? "line-through" : "none",
                opacity: it.done ? 0.5 : 1,
              }}
            >
              {it.text}
            </Box>
          </Box>
        ))}
      </Stack>

      {/* Mock attachment preview */}
      <Box sx={{ mt: 3, pt: 2.5, borderTop: "1px solid rgba(28,25,23,0.06)" }}>
        <Typography
          sx={{
            fontSize: 10,
            fontWeight: 600,
            letterSpacing: "0.1em",
            color: "#a8a29e",
            mb: 1.5,
          }}
        >
          ATTACHMENTS · 2
        </Typography>
        <Stack direction="row" spacing={1}>
          <Box
            sx={{
              width: 64,
              height: 64,
              borderRadius: 1.25,
              background:
                "linear-gradient(135deg, #6366f1 0%, #c2410c 100%)",
              boxShadow: "0 4px 12px rgba(79,70,229,0.18)",
            }}
          />
          <Box
            sx={{
              width: 64,
              height: 64,
              borderRadius: 1.25,
              border: "1px solid rgba(220,38,38,0.18)",
              background: "rgba(254,242,242,0.7)",
              display: "flex",
              flexDirection: "column",
              alignItems: "center",
              justifyContent: "center",
              gap: 0.25,
              color: "#dc2626",
            }}
          >
            <Box sx={{ fontSize: 9, fontWeight: 700, letterSpacing: "0.1em" }}>PDF</Box>
          </Box>
        </Stack>
      </Box>
    </Box>
  );
}

function SocialProof() {
  return (
    <Container maxWidth="md" sx={{ py: { xs: 4, md: 6 }, textAlign: "center" }}>
      <Typography
        variant="overline"
        sx={{ color: "#a8a29e", display: "block", mb: 1.5 }}
      >
        Made for people who write things down
      </Typography>
      <Stack
        direction={{ xs: "column", sm: "row" }}
        spacing={3}
        justifyContent="center"
        alignItems="center"
        sx={{ color: "#78716c", fontSize: 13.5 }}
      >
        <Box>Engineers</Box>
        <Box sx={{ color: "#d6d3d1", display: { xs: "none", sm: "block" } }}>•</Box>
        <Box>Researchers</Box>
        <Box sx={{ color: "#d6d3d1", display: { xs: "none", sm: "block" } }}>•</Box>
        <Box>Designers</Box>
        <Box sx={{ color: "#d6d3d1", display: { xs: "none", sm: "block" } }}>•</Box>
        <Box>Founders</Box>
        <Box sx={{ color: "#d6d3d1", display: { xs: "none", sm: "block" } }}>•</Box>
        <Box>Anyone who thinks</Box>
      </Stack>
    </Container>
  );
}

function Features() {
  return (
    <Container maxWidth="lg" sx={{ py: { xs: 8, md: 12 } }}>
      <Box sx={{ textAlign: "center", mb: { xs: 6, md: 8 }, maxWidth: 640, mx: "auto" }}>
        <Typography
          variant="overline"
          sx={{ color: "#4f46e5", display: "block", mb: 1.5 }}
        >
          Why Numen
        </Typography>
        <Typography
          variant="h2"
          sx={{ mb: 2.5, fontSize: { xs: "2.25rem", sm: "2.875rem" } }}
        >
          Built for thinking,{" "}
          <Box component="span" sx={{ fontStyle: "italic", color: "#4f46e5" }}>
            not formatting.
          </Box>
        </Typography>
        <Typography sx={{ color: "#57534e", fontSize: "1.0625rem", lineHeight: 1.65 }}>
          No menus to learn. No syncing dance. Open it, type, paste, close it.
          Your notes are there next time on any device.
        </Typography>
      </Box>
      <Grid container spacing={3}>
        <Grid item xs={12} md={4}>
          <FeatureCard
            icon={<BoltIcon sx={{ fontSize: 24 }} />}
            iconColor="#4f46e5"
            title="Frictionless input"
            body="Paste a screenshot — it just attaches. Drop in a PDF — same. No upload modals, no pickers, no waiting. Your hand never leaves the keyboard."
          />
        </Grid>
        <Grid item xs={12} md={4}>
          <FeatureCard
            icon={<LockIcon sx={{ fontSize: 24 }} />}
            iconColor="#c2410c"
            title="Private by design"
            body="Per-user isolation. Passwords hashed with bcrypt. JWT-signed sessions. Files behind expiring signed URLs. No tracking, no analytics, no ads."
          />
        </Grid>
        <Grid item xs={12} md={4}>
          <FeatureCard
            icon={<AttachFileIcon sx={{ fontSize: 24 }} />}
            iconColor="#059669"
            title="Notes that hold things"
            body="Images, screenshots, reference PDFs — attached right where they belong. A lightbox for browsing. PDFs open in a new tab. Search everything in milliseconds."
          />
        </Grid>
      </Grid>
    </Container>
  );
}

function FeatureCard({ icon, iconColor, title, body }) {
  return (
    <Box
      sx={{
        p: 4,
        height: "100%",
        borderRadius: 3,
        border: "1px solid rgba(28, 25, 23, 0.06)",
        background: "#ffffff",
        boxShadow: "0 1px 3px rgba(28,25,23,0.04)",
        transition: "transform 0.2s ease, box-shadow 0.2s ease, border-color 0.2s ease",
        "&:hover": {
          transform: "translateY(-2px)",
          boxShadow: "0 12px 24px -8px rgba(28,25,23,0.08)",
          borderColor: "rgba(79,70,229,0.18)",
        },
      }}
    >
      <Box
        sx={{
          width: 48,
          height: 48,
          borderRadius: 2,
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          background: `linear-gradient(135deg, ${iconColor}18 0%, ${iconColor}08 100%)`,
          color: iconColor,
          border: `1px solid ${iconColor}22`,
          mb: 3,
        }}
      >
        {icon}
      </Box>
      <Typography variant="h5" sx={{ mb: 1.25, fontSize: "1.125rem", color: "#1c1917" }}>
        {title}
      </Typography>
      <Typography variant="body2" sx={{ fontSize: "0.9375rem", lineHeight: 1.65 }}>
        {body}
      </Typography>
    </Box>
  );
}

function Testimonial() {
  return (
    <Box
      sx={{
        py: { xs: 8, md: 12 },
        background:
          "linear-gradient(180deg, transparent 0%, rgba(255,255,255,0.6) 50%, transparent 100%)",
      }}
    >
      <Container maxWidth="md">
        <Box
          sx={{
            textAlign: "center",
            position: "relative",
            "&::before": {
              content: '"\\201C"',
              position: "absolute",
              top: -40,
              left: "50%",
              transform: "translateX(-50%)",
              fontSize: 140,
              fontFamily: '"Fraunces", serif',
              color: "rgba(79, 70, 229, 0.12)",
              lineHeight: 1,
              fontWeight: 600,
            },
          }}
        >
          <Typography
            sx={{
              fontFamily: '"Fraunces", serif',
              fontSize: { xs: "1.5rem", sm: "1.875rem" },
              fontWeight: 400,
              color: "#1c1917",
              fontStyle: "italic",
              lineHeight: 1.4,
              mb: 4,
              maxWidth: 720,
              mx: "auto",
              position: "relative",
              zIndex: 1,
              letterSpacing: "-0.015em",
            }}
          >
            Most note apps make me think about the app. This one makes me think
            about my thoughts.
          </Typography>
          <Stack direction="row" spacing={1.5} alignItems="center" justifyContent="center">
            <Avatar
              sx={{
                width: 36,
                height: 36,
                background: "linear-gradient(135deg, #4f46e5 0%, #c2410c 100%)",
                fontSize: 13,
                fontWeight: 600,
              }}
            >
              S
            </Avatar>
            <Box sx={{ textAlign: "left" }}>
              <Typography sx={{ fontSize: 14, fontWeight: 500, color: "#1c1917" }}>
                Sam — Beta user #003
              </Typography>
              <Typography sx={{ fontSize: 12, color: "#78716c" }}>
                Engineering, Bangalore
              </Typography>
            </Box>
          </Stack>
        </Box>
      </Container>
    </Box>
  );
}

function Pricing() {
  return (
    <Container maxWidth="md" sx={{ py: { xs: 8, md: 12 } }}>
      <Box sx={{ textAlign: "center", mb: 6 }}>
        <Typography
          variant="overline"
          sx={{ color: "#4f46e5", display: "block", mb: 1.5 }}
        >
          Pricing
        </Typography>
        <Typography variant="h2" sx={{ mb: 2, fontSize: { xs: "2.25rem", sm: "2.75rem" } }}>
          Honest pricing.
        </Typography>
        <Typography sx={{ color: "#57534e", fontSize: "1.0625rem" }}>
          Free for personal use. Forever.
        </Typography>
      </Box>
      <Grid container spacing={3} justifyContent="center">
        <Grid item xs={12} sm={6}>
          <PriceCard
            name="Personal"
            price="Free"
            period="forever"
            features={[
              "Unlimited notes",
              "1 GB of attachments",
              "Image & PDF support",
              "Search across all notes",
              "Email password recovery",
            ]}
            cta="Start writing"
            ctaTo="/register"
            highlight
          />
        </Grid>
        <Grid item xs={12} sm={6}>
          <PriceCard
            name="Pro"
            price="$5"
            period="/ month"
            features={[
              "Everything in Personal",
              "100 GB of attachments",
              "Rich text formatting",
              "End-to-end encryption",
              "Priority support",
            ]}
            cta="Coming soon"
            disabled
          />
        </Grid>
      </Grid>
    </Container>
  );
}

function PriceCard({ name, price, period, features, cta, ctaTo, highlight, disabled }) {
  return (
    <Box
      sx={{
        p: 4,
        borderRadius: 3,
        border: highlight ? "1px solid rgba(79, 70, 229, 0.3)" : "1px solid rgba(28, 25, 23, 0.06)",
        background: highlight
          ? "linear-gradient(180deg, #ffffff 0%, rgba(79, 70, 229, 0.02) 100%)"
          : "#ffffff",
        boxShadow: highlight
          ? "0 12px 28px -10px rgba(79,70,229,0.15), 0 1px 3px rgba(28,25,23,0.04)"
          : "0 1px 3px rgba(28,25,23,0.04)",
        position: "relative",
      }}
    >
      {highlight && (
        <Chip
          label="Free forever"
          size="small"
          sx={{
            position: "absolute",
            top: 16,
            right: 16,
            height: 22,
            bgcolor: "#4f46e5",
            color: "#fff",
            fontSize: 11,
            fontWeight: 500,
          }}
        />
      )}
      <Typography
        sx={{
          fontFamily: '"Fraunces", serif',
          fontSize: 22,
          fontWeight: 500,
          mb: 1,
          color: "#1c1917",
        }}
      >
        {name}
      </Typography>
      <Box sx={{ display: "flex", alignItems: "baseline", gap: 0.75, mb: 3 }}>
        <Typography
          sx={{
            fontFamily: '"Fraunces", serif',
            fontSize: 42,
            fontWeight: 500,
            color: "#1c1917",
            letterSpacing: "-0.03em",
          }}
        >
          {price}
        </Typography>
        <Typography sx={{ fontSize: 14, color: "#78716c" }}>{period}</Typography>
      </Box>
      <Stack spacing={1.25} sx={{ mb: 3 }}>
        {features.map((f) => (
          <Box key={f} sx={{ display: "flex", alignItems: "center", gap: 1, fontSize: 14, color: "#44403c" }}>
            <CheckIcon sx={{ fontSize: 16, color: "#059669" }} />
            {f}
          </Box>
        ))}
      </Stack>
      <Button
        component={disabled ? "button" : RouterLink}
        to={ctaTo}
        variant={highlight ? "contained" : "outlined"}
        fullWidth
        disabled={disabled}
        endIcon={!disabled && <ArrowForwardIcon />}
      >
        {cta}
      </Button>
    </Box>
  );
}

function FinalCTA() {
  return (
    <Box
      sx={{
        position: "relative",
        py: { xs: 10, md: 14 },
        borderTop: "1px solid rgba(28, 25, 23, 0.05)",
        textAlign: "center",
        background:
          "radial-gradient(ellipse 1000px 400px at 50% 100%, rgba(79, 70, 229, 0.08), transparent 70%)",
      }}
    >
      <Container maxWidth="sm">
        <Typography variant="h2" sx={{ mb: 2, fontSize: { xs: "2rem", sm: "2.5rem" } }}>
          Ready to capture{" "}
          <Box component="span" sx={{ fontStyle: "italic", color: "#4f46e5" }}>
            something?
          </Box>
        </Typography>
        <Typography sx={{ color: "#57534e", mb: 4, fontSize: "1.0625rem" }}>
          Takes 10 seconds. Free forever. No tracking.
        </Typography>
        <Button
          component={RouterLink}
          to="/register"
          variant="contained"
          size="large"
          endIcon={<ArrowForwardIcon />}
          sx={{ px: 4, py: 1.5 }}
        >
          Create your account
        </Button>
      </Container>
    </Box>
  );
}
