export type LogLevel = "debug" | "info" | "warn" | "error" | "silent";

const LEVEL_SEVERITY: Record<LogLevel, number> = {
  debug: 0,
  info: 1,
  warn: 2,
  error: 3,
  silent: 4,
};

function shouldLog(current: LogLevel, message: LogLevel): boolean {
  return LEVEL_SEVERITY[message] >= LEVEL_SEVERITY[current];
}

export interface Logger {
  info(message: string, meta?: Record<string, unknown>): void;
  warn(message: string, meta?: Record<string, unknown>): void;
  error(message: string, meta?: Record<string, unknown>): void;
  debug(message: string, meta?: Record<string, unknown>): void;
}

class ConsoleLogger implements Logger {
  private level: LogLevel;

  constructor(level: LogLevel) {
    this.level = level;
  }

  info(message: string, meta?: Record<string, unknown>) {
    if (shouldLog(this.level, "info")) {
      console.log(`[INFO] ${message}`, meta ?? "");
    }
  }

  warn(message: string, meta?: Record<string, unknown>) {
    if (shouldLog(this.level, "warn")) {
      console.warn(`[WARN] ${message}`, meta ?? "");
    }
  }

  error(message: string, meta?: Record<string, unknown>) {
    if (shouldLog(this.level, "error")) {
      console.error(`[ERROR] ${message}`, meta ?? "");
    }
  }

  debug(message: string, meta?: Record<string, unknown>) {
    if (shouldLog(this.level, "debug")) {
      console.debug(`[DEBUG] ${message}`, meta ?? "");
    }
  }
}

function resolveLogLevel(): LogLevel {
  const raw = process.env.LOG_LEVEL?.toLowerCase();
  if (
    raw === "debug" ||
    raw === "info" ||
    raw === "warn" ||
    raw === "error" ||
    raw === "silent"
  ) {
    return raw;
  }
  return "info";
}

export const logger: Logger = new ConsoleLogger(resolveLogLevel());
