import {
  createContext,
  ReactNode,
  useCallback,
  useContext,
  useState,
} from "react";
import { Snackbar, Alert, type AlertColor } from "@mui/material";

interface SnackbarContext {
  showSnackbar: (message: string, severity?: AlertColor) => void;
}

const noop = () => {};

const snackbarContext = createContext<SnackbarContext>({
  showSnackbar: noop,
});

interface SnackbarProviderProps {
  children: ReactNode;
}

export function SnackbarProvider({ children }: SnackbarProviderProps) {
  const [open, setOpen] = useState(false);
  const [message, setMessage] = useState("");
  const [severity, setSeverity] = useState<AlertColor>("success");

  const showSnackbar = useCallback(
    (message: string, severity: AlertColor = "success") => {
      setMessage(message);
      setSeverity(severity);
      setOpen(true);
    },
    [],
  );

  const handleClose = () => {
    setOpen(false);
  };

  return (
    <snackbarContext.Provider value={{ showSnackbar }}>
      {children}
      <Snackbar
        open={open}
        autoHideDuration={1000}
        onClose={handleClose}
        anchorOrigin={{ vertical: "top", horizontal: "center" }}
      >
        <Alert
          onClose={handleClose}
          severity={severity}
          variant="filled"
          sx={{ width: "100%" }}
        >
          {message}
        </Alert>
      </Snackbar>
    </snackbarContext.Provider>
  );
}

export function useSnackbar() {
  const context = useContext(snackbarContext);

  if (!context) {
    throw Error("SnackbarProvider not found in tree.");
  }

  return context;
}
