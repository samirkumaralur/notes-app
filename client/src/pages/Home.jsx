import { Box, Typography, Button, Stack } from "@mui/material";
import { Link as RouterLink } from "react-router-dom";
import NoteAltOutlinedIcon from "@mui/icons-material/NoteAltOutlined";
import { useAuth } from "../context/AuthContext.jsx";

export default function Home() {
  const { user } = useAuth();
  const name = user?.email?.split("@")[0] || "there";

  return (
    <Box
      sx={{
        maxWidth: 720,
        mx: "auto",
        textAlign: "center",
        py: { xs: 6, sm: 10 },
      }}
    >
      <Typography
        sx={{
          fontFamily: '"Fraunces", serif',
          fontSize: { xs: "2rem", sm: "2.75rem" },
          fontWeight: 600,
          letterSpacing: "-0.02em",
          mb: 2,
          color: "#1c1917",
        }}
      >
        Welcome back, {name}.
      </Typography>
      <Typography
        sx={{
          fontSize: { xs: "1rem", sm: "1.125rem" },
          color: "#57534e",
          mb: 5,
          lineHeight: 1.6,
        }}
      >
        Your thoughts, screenshots, and PDFs — all in one calm place. Open the menu in the top-left to jump into your notes.
      </Typography>

      <Stack direction={{ xs: "column", sm: "row" }} spacing={2} justifyContent="center">
        <Button
          component={RouterLink}
          to="/notes"
          variant="contained"
          size="large"
          startIcon={<NoteAltOutlinedIcon />}
        >
          Go to Notes
        </Button>
      </Stack>
    </Box>
  );
}
