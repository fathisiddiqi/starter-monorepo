export const queryKeys = {
  notes: {
    all: ["notes"] as const,
    list: (search = "") => ["notes", "list", search] as const,
    detail: (id: string) => ["notes", id] as const,
  },
};
