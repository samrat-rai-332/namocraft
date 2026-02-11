type LogLevel = "info" | "warn" | "error";

function toErrorDetails(err: unknown) {
  if (err instanceof Error) {
    return {
      message: err.message,
      stack: err.stack,
      name: err.name,
    };
  }

  return {
    message: String(err),
  };
}

function writeLog(level: LogLevel, event: string, context?: Record<string, unknown>) {
  const payload = {
    level,
    event,
    timestamp: new Date().toISOString(),
    ...context,
  };

  if (level === "error") {
    console.error(JSON.stringify(payload));
    return;
  }

  if (level === "warn") {
    console.warn(JSON.stringify(payload));
    return;
  }

  console.info(JSON.stringify(payload));
}

export const logger = {
  info(event: string, context?: Record<string, unknown>) {
    writeLog("info", event, context);
  },

  warn(event: string, context?: Record<string, unknown>) {
    writeLog("warn", event, context);
  },

  error(event: string, err: unknown, context?: Record<string, unknown>) {
    writeLog("error", event, {
      ...(context || {}),
      error: toErrorDetails(err),
    });
  },
};
