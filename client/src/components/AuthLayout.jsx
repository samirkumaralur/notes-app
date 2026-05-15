import { Box, Typography } from "@mui/material";

export default function AuthLayout({ title, subtitle, children }) {
  return (
    <Box
      sx={{
        display: "flex",
        justifyContent: "center",
        alignItems: "flex-start",
        py: { xs: 2, sm: 6 },
        position: "relative",
        "&::before": {
          content: '""',
          position: "absolute",
          inset: 0,
          background:
            "radial-gradient(ellipse 700px 500px at 50% -10%, rgba(79, 70, 229, 0.06), transparent 60%)",
          pointerEvents: "none",
          zIndex: 0,
        },
      }}
    >
      <Box
        sx={{
          width: "100%",
          maxWidth: 420,
          position: "relative",
          zIndex: 1,
          p: { xs: 3.5, sm: 4.5 },
          borderRadius: 3,
          border: "1px solid rgba(28, 25, 23, 0.06)",
          background: "#ffffff",
          boxShadow:
            "0 1px 3px rgba(28,25,23,0.04), 0 24px 48px -16px rgba(28,25,23,0.1)",
        }}
      >
        <Typography
          variant="h3"
          sx={{ fontSize: "1.875rem", mb: 1 }}
        >
          {title}
        </Typography>
        {subtitle && (
          <Typography variant="body2" sx={{ mb: 3, color: "#57534e", fontSize: "0.9375rem" }}>
            {subtitle}
          </Typography>
        )}
        {children}
      </Box>
    </Box>
  );
}
