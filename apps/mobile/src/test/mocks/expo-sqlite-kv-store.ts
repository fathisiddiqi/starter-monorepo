import { vi } from "vitest";
export default {
  getItemSync: vi.fn((_key: string): string | null => null),
  getItem: vi.fn(async (_key: string): Promise<string | null> => null),
  setItem: vi.fn(
    async (
      _key: string,
      _value: string | ((previous: string | null) => string),
    ): Promise<void> => undefined,
  ),
};
