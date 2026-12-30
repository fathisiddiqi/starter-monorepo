// Whether a write failed because the named unique index already has the value.
// The error is the driver's, or the one the ORM wraps it in.
export const isUniqueViolation = (error: unknown, indexName: string) =>
  [error, (error as { cause?: unknown } | null)?.cause].some((candidate) => {
    const details = candidate as {
      code?: string;
      constraint_name?: string;
    } | null;
    return details?.code === "23505" && details.constraint_name === indexName;
  });
