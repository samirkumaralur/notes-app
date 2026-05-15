import { useState } from "react";
import { Box, Typography, IconButton, Tooltip, Dialog } from "@mui/material";
import PictureAsPdfIcon from "@mui/icons-material/PictureAsPdfOutlined";
import CloseIcon from "@mui/icons-material/Close";
import OpenInNewIcon from "@mui/icons-material/OpenInNew";
import DeleteIcon from "@mui/icons-material/DeleteOutlined";
import ImageIcon from "@mui/icons-material/ImageOutlined";

const formatSize = (bytes) => {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
};

const isImage = (mime) => mime?.startsWith("image/");

export default function AttachmentGrid({ attachments, onDelete, compact = false }) {
  const [lightbox, setLightbox] = useState(null);
  if (!attachments?.length) return null;

  return (
    <>
      <Box
        sx={{
          display: "grid",
          gridTemplateColumns: compact
            ? "repeat(auto-fill, minmax(110px, 1fr))"
            : "repeat(auto-fill, minmax(160px, 1fr))",
          gap: 1.5,
        }}
      >
        {attachments.map((att) =>
          isImage(att.mime_type) ? (
            <ImageTile
              key={att.id}
              att={att}
              onOpen={() => setLightbox(att)}
              onDelete={onDelete}
            />
          ) : (
            <PdfTile key={att.id} att={att} onDelete={onDelete} compact={compact} />
          )
        )}
      </Box>

      <Dialog
        open={!!lightbox}
        onClose={() => setLightbox(null)}
        maxWidth="lg"
        PaperProps={{
          sx: {
            background: "transparent",
            border: "none",
            boxShadow: "none",
            overflow: "visible",
          },
        }}
      >
        {lightbox && (
          <Box sx={{ position: "relative" }}>
            <IconButton
              onClick={() => setLightbox(null)}
              sx={{
                position: "absolute",
                top: -48,
                right: 0,
                color: "#fafafa",
                background: "rgba(28,25,23,0.85)",
                "&:hover": { background: "rgba(28,25,23,0.95)", color: "#fafafa" },
              }}
              size="small"
            >
              <CloseIcon />
            </IconButton>
            <Box
              component="img"
              src={lightbox.url}
              alt={lightbox.original_name}
              sx={{
                maxWidth: "min(90vw, 1200px)",
                maxHeight: "85vh",
                borderRadius: 2,
                boxShadow:
                  "0 50px 100px rgba(28,25,23,0.4), 0 0 0 1px rgba(255,255,255,0.05)",
                display: "block",
                background: "#ffffff",
              }}
            />
            <Typography
              sx={{
                mt: 2,
                color: "#fafafa",
                fontSize: 13,
                textAlign: "center",
                textShadow: "0 1px 2px rgba(0,0,0,0.4)",
              }}
            >
              {lightbox.original_name} · {formatSize(lightbox.size_bytes)}
            </Typography>
          </Box>
        )}
      </Dialog>
    </>
  );
}

function ImageTile({ att, onOpen, onDelete }) {
  return (
    <Box
      sx={{
        position: "relative",
        borderRadius: 2,
        overflow: "hidden",
        border: "1px solid rgba(28, 25, 23, 0.06)",
        background: "#faf8f4",
        aspectRatio: "1 / 1",
        cursor: "pointer",
        boxShadow: "0 1px 2px rgba(28,25,23,0.04)",
        transition: "all 0.2s ease",
        "&:hover": {
          boxShadow: "0 8px 24px -6px rgba(28,25,23,0.12)",
          borderColor: "rgba(79,70,229,0.3)",
          transform: "translateY(-1px)",
          "& .att-overlay": { opacity: 1 },
          "& .att-remove": { opacity: 1 },
        },
      }}
      onClick={onOpen}
    >
      {att.url ? (
        <Box
          component="img"
          src={att.url}
          alt={att.original_name}
          loading="lazy"
          sx={{
            width: "100%",
            height: "100%",
            objectFit: "cover",
            display: "block",
          }}
        />
      ) : (
        <Box
          sx={{
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            height: "100%",
            color: "#a8a29e",
          }}
        >
          <ImageIcon />
        </Box>
      )}
      <Box
        className="att-overlay"
        sx={{
          position: "absolute",
          inset: 0,
          background:
            "linear-gradient(180deg, transparent 50%, rgba(28,25,23,0.7) 100%)",
          opacity: 0,
          transition: "opacity 0.15s ease",
          display: "flex",
          flexDirection: "column",
          justifyContent: "flex-end",
          p: 1.25,
        }}
      >
        <Typography
          sx={{
            color: "#fafafa",
            fontSize: 11.5,
            fontWeight: 500,
            overflow: "hidden",
            textOverflow: "ellipsis",
            whiteSpace: "nowrap",
            textShadow: "0 1px 2px rgba(0,0,0,0.4)",
          }}
        >
          {att.original_name}
        </Typography>
      </Box>
      {onDelete && (
        <Tooltip title="Remove" arrow>
          <IconButton
            size="small"
            onClick={(e) => {
              e.stopPropagation();
              onDelete(att);
            }}
            className="att-remove"
            sx={{
              position: "absolute",
              top: 8,
              right: 8,
              width: 26,
              height: 26,
              background: "rgba(255,255,255,0.95)",
              color: "#1c1917",
              opacity: 0,
              transition: "opacity 0.15s ease",
              boxShadow: "0 2px 6px rgba(28,25,23,0.15)",
              "&:hover": { background: "#ffffff", color: "#dc2626" },
            }}
          >
            <DeleteIcon sx={{ fontSize: 14 }} />
          </IconButton>
        </Tooltip>
      )}
    </Box>
  );
}

function PdfTile({ att, onDelete, compact }) {
  return (
    <Box
      sx={{
        position: "relative",
        borderRadius: 2,
        border: "1px solid rgba(28, 25, 23, 0.06)",
        background:
          "linear-gradient(180deg, rgba(220,38,38,0.03) 0%, #ffffff 100%)",
        p: 1.75,
        display: "flex",
        flexDirection: "column",
        gap: 1,
        cursor: "pointer",
        boxShadow: "0 1px 2px rgba(28,25,23,0.04)",
        transition: "all 0.2s ease",
        minHeight: compact ? 100 : 130,
        "&:hover": {
          boxShadow: "0 8px 24px -6px rgba(28,25,23,0.1)",
          borderColor: "rgba(220,38,38,0.25)",
          transform: "translateY(-1px)",
        },
      }}
      onClick={() => att.url && window.open(att.url, "_blank", "noopener,noreferrer")}
    >
      <Box
        sx={{
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
        }}
      >
        <Box
          sx={{
            width: 38,
            height: 38,
            borderRadius: 1.5,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            background:
              "linear-gradient(135deg, rgba(220,38,38,0.1) 0%, rgba(220,38,38,0.04) 100%)",
            color: "#dc2626",
            border: "1px solid rgba(220,38,38,0.15)",
          }}
        >
          <PictureAsPdfIcon sx={{ fontSize: 20 }} />
        </Box>
        {onDelete ? (
          <Tooltip title="Remove" arrow>
            <IconButton
              size="small"
              onClick={(e) => {
                e.stopPropagation();
                onDelete(att);
              }}
              sx={{ width: 26, height: 26, "&:hover": { color: "#dc2626" } }}
            >
              <DeleteIcon sx={{ fontSize: 15 }} />
            </IconButton>
          </Tooltip>
        ) : (
          <OpenInNewIcon sx={{ fontSize: 14, color: "#a8a29e" }} />
        )}
      </Box>
      <Box sx={{ mt: "auto", minWidth: 0 }}>
        <Typography
          sx={{
            fontSize: 13,
            fontWeight: 600,
            color: "#1c1917",
            overflow: "hidden",
            textOverflow: "ellipsis",
            display: "-webkit-box",
            WebkitLineClamp: 2,
            WebkitBoxOrient: "vertical",
            lineHeight: 1.3,
          }}
        >
          {att.original_name}
        </Typography>
        <Typography sx={{ fontSize: 11, color: "#a8a29e", mt: 0.5, letterSpacing: "0.02em" }}>
          PDF · {formatSize(att.size_bytes)}
        </Typography>
      </Box>
    </Box>
  );
}
