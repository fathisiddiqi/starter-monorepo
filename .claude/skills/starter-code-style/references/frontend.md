# Frontend: apps/web and apps/web-admin

Next.js App Router (through vinext on Cloudflare), Tailwind v4, shadcn/ui, react-query, react-hook-form, zustand, vitest with Testing Library. Reference flow: `notes` (page, view, feature data, service, queries). `web-admin` follows the same layering with fewer folders.

## Layout

```
apps/web/src/
  app/app/...                      the signed-in area (e.g. app/app/notes)
  app/auth/...                     login, register
  components/ui/                   shadcn primitives and shared building blocks
  components/common/               app-wide pieces (PageHeader, EmptyState, ErrorState)
  components/<module>/             module views and widgets
  features/<module>/               pure data shaping, no React
  services/<module>.ts             HTTP calls
  queries/<module>.ts              react-query hooks and query keys
  store/                           zustand stores
  hooks/                           reusable hooks (use-*.ts)
  lib/                             api-client, query-client, utils, public-env
```

Data flows one way: `services` → `queries` → `page` → `features` (shape) → `components/<module>` view. A component never calls `api` or a service directly; it goes through a query hook.

## Service (`services/<module>.ts`)

```ts
import type { Note, SaveNotePayload } from "@starter/schema";
import { api } from "@/lib/api-client";
import type { ApiResponse } from "@/types/api";

export type { Note, SaveNotePayload };

const PATH = "/api/v1/notes";

export const notesService = {
  getNotes: async (): Promise<Note[]> => {
    const response = await api.get<ApiResponse<{ notes: Note[] }>>(PATH);
    return response.data.data.notes;
  },
  createNote: async (data: SaveNotePayload): Promise<Note> => {
    const response = await api.post<ApiResponse<Note>>(PATH, data);
    return response.data.data;
  },
};
```

- One exported object `<module>Service`. Each method has an explicit `Promise<T>` return type and returns `response.data.data`.
- Use the `api` axios instance from `@/lib/api-client`. It attaches the token and throws `ApiError` with the server message. Do not use `fetch` and do not add auth handling in a service.
- Types are inferred from `@starter/schema` and re-exported from the service file. Other layers import types from the service, not by re-inferring.

## Queries (`queries/<module>.ts`)

```ts
export const noteKeys = {
  all: ["notes"] as const,
  list: () => [...noteKeys.all, "list"] as const,
  detail: (noteId: string) => [...noteKeys.all, "detail", noteId] as const,
};

export const useGetNotesQuery = () => {
  return useQuery({
    queryKey: noteKeys.list(),
    queryFn: notesService.getNotes,
  });
};

export const useCreateNoteMutation = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (data: SaveNotePayload) => notesService.createNote(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: noteKeys.all });
    },
  });
};
```

- A `<module>Keys` factory per file. Never write a query key as an inline array.
- Hook names: `useGet<Entity>Query`, `useGet<Entities>Query`, `use<Verb><Entity>Mutation`.
- Queries set `enabled` from their required ids. Mutations invalidate the list keys and any detail key they affect in `onSuccess`.
- The query client in `lib/query-client.ts` toasts every error globally; set `meta: { silentError: true }` on a query or mutation whose caller shows its own error.
- Toasts and navigation belong to the component that calls the mutation, not to the hook.
- Server state lives in react-query. Do not copy it into `useState` or zustand.

## Pages, features, views

**Page** (`app/.../page.tsx`): `"use client"`, `export default function Page()`. It owns search/filter/page state, calls query hooks, and renders one view. No table markup or layout here.

**Feature data** (`features/<module>/<name>-data.ts`): pure functions such as `createNoteListData` and `filterNoteListData`, plus the row and summary types they produce. No React, no hooks, no fetching. This is where joining, labeling, searching, sorting, and summarizing go, so they can be unit tested without rendering.

**View** (`components/<module>/<name>-view.tsx`): presentational. Props are data and callbacks, declared as `interface <Name>Props`. Views take `isLoading`, `isError`, and `onRetry` and render all four states: loading with `Skeleton`, failure with `ErrorState`, nothing found with `EmptyState`, and data.

Small components used by one route can live in that route's `_components/` folder. Anything used by two or more routes goes to `components/<module>/` or `components/common/`. A file that grows past roughly 300 lines is a sign that a sub-component or feature function should be extracted.

## Component conventions

- Function declarations with named exports: `export function NoteListView({ ... }: NoteListViewProps)`. Default exports are only for Next.js `page.tsx` and `layout.tsx`.
- Add `"use client"` only when the file uses state, effects, event handlers, or browser APIs.
- Option lists and class-name constants are `UPPER_SNAKE_CASE` constants at module top, typed `ReadonlyArray<{ value; label }>` with Indonesian labels.
- Reuse before building. Check `components/ui` and `components/common` first.
- Every piece of UI is a shadcn component from `components/ui`, never the browser's own control, a hand-rolled element, or another UI library. A button is `Button`, not a styled `<button>`. A text field is `Input` or `Textarea`. A dropdown is `Select`, not `<select>`. A modal is `Dialog`, `AlertDialog`, or `Sheet`. Hand-rolled controls look different on every device, ignore the design tokens, and miss keyboard and screen-reader behaviour.
- When the component you need is not in `components/ui`, add it there before using it; do not build a one-off inside a module folder.
  - If shadcn has it, add it from `apps/web` with `pnpm dlx shadcn@latest add <name>` (config in `components.json`: `new-york` style, lucide icons), then restyle the generated file to match ours.
  - If shadcn does not have it, write it in `components/ui/<name>.tsx` by composing existing primitives (Radix through shadcn).
  - Either way it must follow our style: semantic color tokens only, `cn()` for class merging, `class-variance-authority` for variants, a `data-slot` attribute on the root as in `button.tsx`, `className` and the remaining props passed through, Indonesian for any built-in text, and a spec in `components/ui/__tests__`. Match the radius, heights, and focus ring of `button.tsx` and `input.tsx`.
- Icons come from `lucide-react`.
- User feedback is `toast.success(...)` / `toast.error(...)` from `sonner`, in Indonesian.

## Styling

- Tailwind utilities only, merged with `cn()` from `@/lib/utils`. No inline `style`, no CSS modules, no new global CSS for a single component.
- Colors are the semantic tokens defined in `app/globals.css`: `bg-primary`, `text-primary-foreground`, `bg-card`, `border-border`, `text-muted-foreground`, `bg-destructive/10 text-destructive`. No hex values and no raw palette classes such as `bg-green-500`.
- Every design change ships on mobile too. Mobile-first is a rule, not a preference:
  - Write the phone layout as the base classes and add `sm:` / `lg:` on top for wider screens. Never start from desktop and patch down.
  - Nothing a desktop user can do may be missing on a phone. Do not hide a control with `hidden lg:flex` to make a row fit; stack it, wrap the row (`flex-wrap`, `basis-full`), or move it into a sheet or menu.
  - The page must hold from 360px up with no horizontal scroll: let fields shrink (`min-w-0`, `flex-1`), avoid fixed widths below `lg:`, truncate or wrap long text, and keep tap targets at least 44px tall (`h-11` on phones, a denser height from `lg:`).
  - Dialogs and popovers must fit a phone: cap the width at the viewport and scroll inside (`max-h-[90vh] overflow-y-auto`).
- Variants of a primitive are expressed with `class-variance-authority`, as in `components/ui/button.tsx`.

## Forms

```tsx
type FormValues = z.infer<typeof saveNoteSchema>;

const form = useForm<FormValues>({
  resolver: zodResolver(saveNoteSchema),
  defaultValues,
});

const onSubmit = async (data: FormValues) => {
  try {
    await createMutation.mutateAsync(data);
    form.reset();
    toast.success("Catatan berhasil disimpan");
  } catch (error) {
    toast.error("Gagal menyimpan catatan");
    console.error(error);
  }
};
```

- react-hook-form with `zodResolver` and the same schema the API validates with. If the form needs different fields, derive it from the shared schema with `.extend`, `.pick`, or `.omit` instead of writing a second one.
- Fields are built from `components/ui/form` (`Form`, `FormField`, `FormItem`, `FormLabel`, `FormControl`, `FormMessage`).
- A picker inside a form is wired through `FormField`: pass `field.value` and `field.onChange`, and wrap the trigger in `FormControl` so the `FormLabel` names it. Do not `register` a native `<select>` or date input to save a few lines.
- Submit with `mutateAsync` inside `try/catch`, disable the submit button while `isPending`, and show a `Loader2` spinner in it.

## Client state

Zustand is for client-only state that several distant components need, such as auth tokens in `store/auth.ts`. Stores are `use<Name>Store`, created with `create<State>()(...)` and `persist` when they must survive a reload. State used by one screen stays in `useState`.

Environment values are read through `publicEnv` in `lib/public-env.ts`, not `process.env` in components.

## Tests

Every new component, page, and feature module gets a spec in a `__tests__` folder beside the code, run before you report the work as done. How to write it (feature data, views, pages, which queries and mocks to use) is in the `starter-testing` skill; read it before writing or changing a spec.
