import { z } from "zod";

export const appThemeSchema = z.enum(["light", "calm"]);
export type AppTheme = z.infer<typeof appThemeSchema>;

export const languageSchema = z.enum(["en", "id"]);
export type Language = z.infer<typeof languageSchema>;
