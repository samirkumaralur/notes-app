import { useEffect, useState } from "react";
import { Box, IconButton, Typography, Tooltip } from "@mui/material";
import DeleteIcon from "@mui/icons-material/DeleteOutlined";
import PictureAsPdfIcon from "@mui/icons-material/PictureAsPdfOutlined";

const formatSize = (bytes) => {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
};

export default function PendingFileList({ files, onRemove }) {
  if (!files.length) return null;
  return (
    <Box
      sx={{
        display: "grid",
        gridTemplateColumns: "repeat(auto-fill, minmax(110px, 1fr))",
        gap: 1.25,
      }}
    >
      {files.map((file, i) => (
        <PendingTile key={`${file.name}-${i}`} file={file} onRemove={() => onRemove(i)} />
      ))}
    </Box>
  );
}

function PendingTile({ file, onRemove }) {
  const isImg = file.type.startsWith("image/");
  const [previewUrl, setPreviewUrl] = useState(null);

  useEffect(() => {
    if (!isImg) return;
    const url = URL.createObjectURL(file);
    setPreviewUrl(url);
    return () => URL.revokeObjectURL(url);
  }, [file, isImg]);

  return (
    <Box
      sx={{
        position: "relative",
        borderRadius: 1.5,
        overflow: "hidden",
        border: "1px solid rgba(28,25,23,0.08)",
        background: "#faf8f4",
        aspectRatio: "1 / 1",
        boxShadow: "0 1px 2px rgba(28,25,23,0.03)",
        "&:hover .pf-remove": { opacity: 1 },
      }}
    >
      {isImg && previewUrl ? (
        <Box
          component="img"
          src={previewUrl}
          alt={file.name}
          sx={{ width: "100%", height: "100%", objectFit: "cover", display: "block" }}
        />
      ) : (
        <Box
          sx={{
            height: "100%",
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            justifyContent: "center",
            color: "#dc2626",
            gap: 0.5,
            p: 1,
            background:
              "linear-gradient(180deg, rgba(220,38,38,0.04) 0%, transparent 100%)",
          }}
        >
          <PictureAsPdfIcon sx={{ fontSize: 26 }} />
          <Typography sx={{ fontSize: 10.5, color: "#78716c", fontWeight: 600, letterSpacing: "0.1em" }}>
            PDF
          </Typography>
        </Box>
      )}
      <Box
        sx={{
          position: "absolute",
          left: 0,
          right: 0,
          bottom: 0,
          background:
            "linear-gradient(180deg, transparent 0%, rgba(28,25,23,0.85) 100%)",
          px: 0.85,
          py: 0.65,
        }}
      >
        <Typography
          sx={{
            fontSize: 11,
            color: "#fafafa",
            overflow: "hidden",
            textOverflow: "ellipsis",
            whiteSpace: "nowrap",
            fontWeight: 500,
            textShadow: "0 1px 1px rgba(0,0,0,0.3)",
          }}
        >
          {file.name}
        </Typography>
        <Typography sx={{ fontSize: 10, color: "#d6d3d1" }}>
          {formatSize(file.size)}
        </Typography>
      </Box>
      <Tooltip title="Remove" arrow>
        <IconButton
          size="small"
          onClick={onRemove}
          className="pf-remove"
          sx={{
            position: "absolute",
            top: 4,
            right: 4,
            width: 24,
            height: 24,
            background: "rgba(255,255,255,0.95)",
            color: "#1c1917",
            opacity: 0,
            transition: "opacity 0.15s ease",
            boxShadow: "0 2px 4px rgba(28,25,23,0.15)",
            "&:hover": { background: "#ffffff", color: "#dc2626" },
          }}
        >
          <DeleteIcon sx={{ fontSize: 13 }} />
        </IconButton>
      </Tooltip>
    </Box>
  );
}
