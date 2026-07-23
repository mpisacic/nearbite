import React from "react";
import ReactDOM from "react-dom/client";
import { BrowserRouter } from "react-router-dom";
import { ThemeProvider, createTheme, CssBaseline } from "@mui/material";
import FingerprintJS from "@fingerprintjs/fingerprintjs";
import { setBearerToken } from "./api/client";
import App from "./App";

const theme = createTheme({
  palette: {
    mode: "light",
    primary: { main: "#1976d2" },
  },
});

async function init() {
  // Obtain visitor fingerprint for Bearer token authentication
  const fp = await FingerprintJS.load();
  const result = await fp.get();
  setBearerToken(result.visitorId);

  ReactDOM.createRoot(document.getElementById("root")!).render(
    <React.StrictMode>
      <ThemeProvider theme={theme}>
        <CssBaseline />
        <BrowserRouter>
          <App />
        </BrowserRouter>
      </ThemeProvider>
    </React.StrictMode>,
  );
}

init();
