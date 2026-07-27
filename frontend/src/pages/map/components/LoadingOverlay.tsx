import { useState, useEffect, useRef } from "react";
import { Box, Typography } from "@mui/material";

const LOADING_TEXTS = [
  "Munching data…",
  "Scanning the area…",
  "Finding hidden gems…",
  "Sniffing out restaurants…",
];

const MIN_DISPLAY_MS = 1200; // Even if backend is really fast, give user some notion of stuff "happening in the background"

interface LoadingOverlayProps {
  visible: boolean;
}

export default function LoadingOverlay({ visible }: LoadingOverlayProps) {
  const [show, setShow] = useState(false);
  const [textIndex, setTextIndex] = useState(0);
  const counterRef = useRef(0);
  const shownAtRef = useRef(0);
  const hideTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    if (visible) {
      // Cancel any pending hide
      if (hideTimerRef.current !== null) {
        clearTimeout(hideTimerRef.current);
        hideTimerRef.current = null;
      }

      counterRef.current += 1;
      setTextIndex(counterRef.current % LOADING_TEXTS.length);
      shownAtRef.current = Date.now();
      setShow(true);
    } else {
      const elapsed = Date.now() - shownAtRef.current;
      const remaining = MIN_DISPLAY_MS - elapsed;

      if (remaining > 0) {
        hideTimerRef.current = setTimeout(() => setShow(false), remaining);
      } else {
        setShow(false);
      }
    }
  }, [visible]);

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      if (hideTimerRef.current !== null) clearTimeout(hideTimerRef.current);
    };
  }, []);

  if (!show) {
    return null;
  }

  return (
    <Box
      sx={{
        position: "absolute",
        inset: 0,
        zIndex: 100,
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        backgroundColor: "rgba(255, 255, 255, 0.35)",
        backdropFilter: "blur(8px)",
        WebkitBackdropFilter: "blur(8px)",
      }}
    >
      <Typography
        variant="h5"
        sx={{
          fontWeight: 600,
          color: "text.primary",
          textShadow: "0 2px 12px rgba(255,255,255,0.85)",
        }}
      >
        {LOADING_TEXTS[textIndex]}
      </Typography>
    </Box>
  );
}
