// src/lib/developer/errors.ts

export interface DeveloperError {
  reason: string;
  solution: string;
  line?: number;
  column?: number;
}

export function makeError(reason: string, solution: string, line?: number, column?: number): DeveloperError {
  return { reason, solution, line, column };
}

export function formatParsingError(err: any): DeveloperError {
  const msg = err.message || String(err);
  if (msg.includes("JSON")) {
    return makeError(
      "Invalid JSON syntax structure.",
      "Check for missing double quotes around keys, trailing commas, or unmatched brackets.",
      err.line,
      err.column
    );
  }
  return makeError(
    "Processing failed.",
    `An unexpected error occurred: ${msg}. Review your input format and retry.`,
    err.line,
    err.column
  );
}
