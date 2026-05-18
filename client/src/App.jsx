import { Routes, Route, Navigate, Link as RouterLink, useNavigate, useLocation } from "react-router-dom";
import {
  AppBar,
  Toolbar,
  Container,
  Box,
  Typography,
  Button,
  IconButton,
  Menu,
  MenuItem,
  Avatar,
  Divider,
  Tooltip,
  Drawer,
  List,
  ListItem,
  ListItemButton,
  ListItemIcon,
  ListItemText,
} from "@mui/material";
import LogoutIcon from "@mui/icons-material/Logout";
import MenuIcon from "@mui/icons-material/Menu";
import HomeOutlinedIcon from "@mui/icons-material/HomeOutlined";
import NoteAltOutlinedIcon from "@mui/icons-material/NoteAltOutlined";
import HubIcon from "@mui/icons-material/Hub";
import { useState } from "react";
import Landing from "./pages/Landing.jsx";
import Home from "./pages/Home.jsx";
import Login from "./pages/Login.jsx";
import Register from "./pages/Register.jsx";
import Notes from "./pages/Notes.jsx";
import Models from "./pages/Models.jsx";
import ModelSnapshot from "./pages/ModelSnapshot.jsx";
import ForgotPassword from "./pages/ForgotPassword.jsx";
import ResetPassword from "./pages/ResetPassword.jsx";
import { useAuth } from "./context/AuthContext.jsx";

function PrivateRoute({ children }) {
  const { user } = useAuth();
  return user ? children : <Navigate to="/login" replace />;
}

function GuestOnly({ children }) {
  const { user } = useAuth();
  return user ? <Navigate to="/notes" replace /> : children;
}

function Logo() {
  return (
    <Box
      component={RouterLink}
      to="/"
      sx={{
        display: "flex",
        alignItems: "center",
        gap: 1.25,
        textDecoration: "none",
        color: "inherit",
      }}
    >
      <Box
        sx={{
          width: 30,
          height: 30,
          borderRadius: 1.5,
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          background: "linear-gradient(135deg, #4f46e5 0%, #c2410c 100%)",
          color: "white",
          fontWeight: 700,
          fontSize: 15,
          fontFamily: '"Fraunces", serif',
          boxShadow: "0 4px 12px rgba(79, 70, 229, 0.3), inset 0 1px 0 rgba(255,255,255,0.2)",
        }}
      >
        N
      </Box>
      <Typography
        sx={{
          fontFamily: '"Fraunces", serif',
          fontSize: "1.125rem",
          fontWeight: 600,
          letterSpacing: "-0.01em",
        }}
      >
        Numen
      </Typography>
    </Box>
  );
}

function UserMenu() {
  const { user, logout } = useAuth();
  const nav = useNavigate();
  const [anchor, setAnchor] = useState(null);
  if (!user) return null;
  const initial = (user.email?.[0] || "?").toUpperCase();
  return (
    <>
      <Tooltip title={user.email} arrow>
        <IconButton onClick={(e) => setAnchor(e.currentTarget)} size="small" sx={{ p: 0.5 }}>
          <Avatar
            sx={{
              width: 32,
              height: 32,
              background: "linear-gradient(135deg, #4f46e5 0%, #c2410c 100%)",
              fontSize: 13,
              fontWeight: 600,
              boxShadow: "0 2px 6px rgba(79, 70, 229, 0.3)",
            }}
          >
            {initial}
          </Avatar>
        </IconButton>
      </Tooltip>
      <Menu
        anchorEl={anchor}
        open={Boolean(anchor)}
        onClose={() => setAnchor(null)}
        anchorOrigin={{ vertical: "bottom", horizontal: "right" }}
        transformOrigin={{ vertical: "top", horizontal: "right" }}
        PaperProps={{ sx: { mt: 1.25, minWidth: 220 } }}
      >
        <Box sx={{ px: 2, py: 1.25 }}>
          <Typography variant="caption" sx={{ color: "#78716c" }}>
            Signed in as
          </Typography>
          <Typography variant="body2" noWrap sx={{ fontWeight: 500, color: "#1c1917" }}>
            {user.email}
          </Typography>
        </Box>
        <Divider />
        <MenuItem
          onClick={() => {
            setAnchor(null);
            logout();
            nav("/");
          }}
        >
          <LogoutIcon fontSize="small" sx={{ mr: 1.5, color: "#78716c" }} />
          Sign out
        </MenuItem>
      </Menu>
    </>
  );
}

function NavDrawer({ open, onClose }) {
  const { pathname } = useLocation();
  const items = [
    { label: "Home", to: "/", icon: <HomeOutlinedIcon /> },
    { label: "Notes", to: "/notes", icon: <NoteAltOutlinedIcon /> },
    { label: "Models", to: "/models", icon: <HubIcon /> },
  ];

  return (
    <Drawer anchor="left" open={open} onClose={onClose}>
      <Box sx={{ width: 260, pt: 2 }} role="presentation">
        <Box sx={{ px: 2, pb: 2 }}>
          <Logo />
        </Box>
        <Divider />
        <List sx={{ pt: 1 }}>
          {items.map((item) => {
            const selected = pathname === item.to;
            return (
              <ListItem key={item.to} disablePadding>
                <ListItemButton
                  component={RouterLink}
                  to={item.to}
                  selected={selected}
                  onClick={onClose}
                  sx={{
                    mx: 1,
                    borderRadius: 1,
                    "&.Mui-selected": {
                      bgcolor: "rgba(79, 70, 229, 0.08)",
                      "&:hover": { bgcolor: "rgba(79, 70, 229, 0.12)" },
                    },
                  }}
                >
                  <ListItemIcon sx={{ minWidth: 40, color: selected ? "#4f46e5" : "#78716c" }}>
                    {item.icon}
                  </ListItemIcon>
                  <ListItemText
                    primary={item.label}
                    primaryTypographyProps={{
                      fontSize: 14,
                      fontWeight: selected ? 600 : 500,
                      color: selected ? "#4f46e5" : "#1c1917",
                    }}
                  />
                </ListItemButton>
              </ListItem>
            );
          })}
        </List>
      </Box>
    </Drawer>
  );
}

function AppHeader() {
  const { user } = useAuth();
  const { pathname } = useLocation();
  const isLanding = pathname === "/" && !user;
  const [drawerOpen, setDrawerOpen] = useState(false);

  return (
    <AppBar position="sticky" elevation={0}>
      <Container maxWidth={isLanding ? "lg" : false} sx={{ px: { xs: 2, sm: 3, md: 4 } }}>
        <Toolbar disableGutters sx={{ minHeight: 64 }}>
          {user && (
            <IconButton
              edge="start"
              onClick={() => setDrawerOpen(true)}
              aria-label="open navigation menu"
              sx={{ mr: 1.5, color: "#44403c" }}
            >
              <MenuIcon />
            </IconButton>
          )}
          <Box sx={{ flexGrow: 1 }}>
            <Logo />
          </Box>
          {user ? (
            <UserMenu />
          ) : (
            <Box sx={{ display: "flex", gap: 1, alignItems: "center" }}>
              <Button component={RouterLink} to="/login" size="small" sx={{ color: "#44403c" }}>
                Sign in
              </Button>
              <Button component={RouterLink} to="/register" variant="contained" size="small">
                Get started
              </Button>
            </Box>
          )}
        </Toolbar>
      </Container>
      {user && <NavDrawer open={drawerOpen} onClose={() => setDrawerOpen(false)} />}
    </AppBar>
  );
}

function AppFooter() {
  return (
    <Box
      component="footer"
      sx={{
        py: 4,
        textAlign: "center",
        color: "#a8a29e",
        fontSize: 13,
        borderTop: "1px solid rgba(28, 25, 23, 0.05)",
        mt: 6,
      }}
    >
      <Box sx={{ mb: 1 }}>
        <Typography
          component="span"
          sx={{
            fontFamily: '"Fraunces", serif',
            fontSize: 14,
            fontWeight: 500,
            color: "#57534e",
          }}
        >
          Numen
        </Typography>
        <Typography component="span" sx={{ mx: 1, color: "#d6d3d1" }}>
          ·
        </Typography>
        <Typography component="span" sx={{ fontSize: 13, color: "#a8a29e" }}>
          Built with care · © {new Date().getFullYear()}
        </Typography>
      </Box>
    </Box>
  );
}

export default function App() {
  const { user } = useAuth();
  const { pathname } = useLocation();
  const isLanding = pathname === "/" && !user;

  return (
    <Box
      sx={{
        minHeight: "100vh",
        display: "flex",
        flexDirection: "column",
        bgcolor: "background.default",
      }}
    >
      <AppHeader />

      {isLanding ? (
        <Routes>
          <Route path="/" element={<Landing />} />
        </Routes>
      ) : (
        <Box sx={{ flexGrow: 1, py: { xs: 4, sm: 6 }, px: { xs: 2, sm: 3, md: 4 } }}>
          <Routes>
            <Route path="/" element={user ? <Home /> : <Navigate to="/login" />} />
            <Route path="/notes" element={<PrivateRoute><Notes /></PrivateRoute>} />
            <Route path="/models" element={<PrivateRoute><Models /></PrivateRoute>} />
            <Route path="/models/snapshots/:id" element={<PrivateRoute><ModelSnapshot /></PrivateRoute>} />
            <Route path="/login" element={<GuestOnly><Login /></GuestOnly>} />
            <Route path="/register" element={<GuestOnly><Register /></GuestOnly>} />
            <Route path="/forgot-password" element={<GuestOnly><ForgotPassword /></GuestOnly>} />
            <Route path="/reset-password" element={<GuestOnly><ResetPassword /></GuestOnly>} />
          </Routes>
        </Box>
      )}

      <AppFooter />
    </Box>
  );
}
