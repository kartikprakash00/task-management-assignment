export function toServerError(error: unknown) {
  if (error instanceof Error && error.name.startsWith("Mongo")) {
    return {
      error: "Database connection failed. Check your MongoDB URI, Atlas Network Access IP allowlist, and database user credentials.",
      status: 503,
    };
  }

  return {
    error: "Something went wrong on the server.",
    status: 500,
  };
}
