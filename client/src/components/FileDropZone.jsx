import { useRef, useState } from "react";
import { Box, Typography } from "@mui/material";
import CloudUploadIcon from "@mui/icons-material/CloudUploadOutlined";

const ACCEPT = "image/jpeg,image/png,image/gif,image/webp,application/pdf";
const ACCEPT_MIMES = new Set(ACCEPT.split(","));
const MAX_BYTES = 10 * 1024 * 1024;

export default function FileDropZone({ onFiles, disabled }) {
  const inputRef = useRef(null);
  const [dragOver, setDragOver] = useState(false);

  const filterValid = (files, onReject) => {
    const valid = [];
    const errors = [];
    for (const f of files) {
      if (!ACCEPT_MIMES.has(f.type)) {
        errors.push(`${f.name}: unsupported type`);
        continue;
      }
      if (f.size > MAX_BYTES) {
        errors.push(`${f.name}: too large (max 10 MB)`);
        continue;
      }
      valid.push(f);
    }
    if (errors.length && onReject) onReject(errors);
    return valid;
  };

  const handleFiles = (files) => {
    const valid = filterValid(files, (errors) => onFiles([], errors));
    if (valid.length) onFiles(valid, []);
  };

  return (
    <Box
      onClick={() => !disabled && inputRef.current?.click()}
      onDragOver={(e) => {
        e.preventDefault();
        if (!disabled) setDragOver(true);
      }}
      onDragLeave={() => setDragOver(false)}
      onDrop={(e) => {
        e.preventDefault();
        setDragOver(false);
        if (disabled) return;
        handleFiles(Array.from(e.dataTransfer.files));
      }}
      sx={{
        border: "1.5px dashed",
        borderColor: dragOver ? "#4f46e5" : "rgba(28, 25, 23, 0.14)",
        background: dragOver ? "rgba(79, 70, 229, 0.04)" : "#faf8f4",
        borderRadius: 2,
        py: 2.5,
        px: 2,
        cursor: disabled ? "not-allowed" : "pointer",
        textAlign: "center",
        transition: "all 0.15s ease",
        opacity: disabled ? 0.5 : 1,
        "&:hover": disabled
          ? {}
          : {
              borderColor: "rgba(79, 70, 229, 0.5)",
              background: "rgba(79, 70, 229, 0.02)",
            },
      }}
    >
      <input
        ref={inputRef}
        type="file"
        hidden
        multiple
        accept={ACCEPT}
        onChange={(e) => {
          handleFiles(Array.from(e.target.files || []));
          e.target.value = "";
        }}
      />
      <CloudUploadIcon sx={{ fontSize: 22, color: "#4f46e5", mb: 0.5 }} />
      <Typography sx={{ fontSize: 14, color: "#1c1917", fontWeight: 500 }}>
        Drop, click, or paste with{" "}
        <Box
          component="kbd"
          sx={{
            fontFamily: "inherit",
            fontSize: 11,
            px: 0.75,
            py: 0.1,
            borderRadius: 0.75,
            border: "1px solid rgba(28,25,23,0.12)",
            background: "#ffffff",
            color: "#4f46e5",
            fontWeight: 600,
            verticalAlign: "baseline",
            boxShadow: "0 1px 0 rgba(28,25,23,0.04)",
          }}
        >
          ⌘V
        </Box>
      </Typography>
      <Typography sx={{ fontSize: 12, color: "#a8a29e", mt: 0.5 }}>
        PNG · JPG · GIF · WebP · PDF — up to 10 MB each
      </Typography>
    </Box>
  );
}
