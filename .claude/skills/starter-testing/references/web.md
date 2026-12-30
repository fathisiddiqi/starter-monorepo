# Web tests

Vitest in `jsdom` with Testing Library, for `apps/web` and `apps/web-admin`. Unlike the API, web specs import what they use:

```ts
import { fireEvent, render, screen, within } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
```

`src/test/test-setup.ts` already loads the `jest-dom` matchers and stubs `matchMedia` and `ResizeObserver`. Extend that file only for something every spec needs.

## Contents

- Feature data specs
- View specs
- Page specs
- Queries on screen
- Interaction and async
- Mocks and fixtures

## Feature data specs

Reference: `features/notes/__tests__/note-list-data.spec.ts`.

Feature data is pure functions, so these are the cheapest and most thorough specs. Put the logic there and test it there, instead of testing it through a rendered component.

```ts
const note = (overrides: Partial<Note> = {}): Note => ({
  id: "note-1",
  title: "Catatan belanja",
  content: null,
  createdAt: new Date("2026-11-14T03:42:00.000Z").getTime(),
  updatedAt: new Date("2026-11-14T03:42:00.000Z").getTime(),
  ...overrides,
});

describe("filterNoteListData", () => {
  it("matches the search text anywhere in the title, case-insensitively", () => {
    expect(filterNoteListData([note({ title: "Belanja Mingguan" })], "belanja"))
      .toHaveLength(1);
  });
});
```

- Fixtures are typed with the schema type (`Note` from `@starter/schema`), so a renamed field breaks the spec.
- Anything that formats a date takes the timezone and "now" as arguments; the spec passes fixed values and a comment giving the local time they stand for. Never depend on the machine's timezone or the current date.
- One `describe` per exported function.

## View specs

Reference: `components/notes/__tests__/note-list-view.spec.tsx`.

A view takes data and callbacks as props, so its spec needs no module mocks.

```tsx
describe("NoteListView", () => {
  const onRetry = vi.fn();
  const onCreate = vi.fn();

  const renderView = (
    props: Partial<Parameters<typeof NoteListView>[0]> = {},
  ) =>
    render(
      <NoteListView
        notes={[note()]}
        isLoading={false}
        isError={false}
        onRetry={onRetry}
        onCreate={onCreate}
        {...props}
      />,
    );

  beforeEach(() => {
    vi.clearAllMocks();
  });
});
```

- A `renderView(props)` helper with complete default props; each test passes only what it changes.
- Cover the four states: data, loading, error (and that retry calls `onRetry`), and empty.
- Cover each callback: the right control calls it with the right argument, and a disabled or pending control does not.

## Page specs

Reference: the spec beside `app/app/notes/page.tsx`.

A page wires hooks to a view. Its spec mocks the hooks and checks the wiring; the rendering details are already covered by the view spec.

```tsx
const useGetNotesQuery = vi.fn();
const createNote = vi.fn();

vi.mock("next/navigation", () => ({
  usePathname: () => "/app/notes",
  useRouter: () => ({ push: vi.fn() }),
}));

vi.mock("sonner", () => ({
  toast: { error: vi.fn(), success: vi.fn() },
}));

vi.mock("@/queries/notes", () => ({
  useGetNotesQuery: () => useGetNotesQuery(),
  useCreateNoteMutation: () => ({ mutateAsync: createNote, isPending: false }),
}));

const loaded = (notes: Note[]) => ({
  data: notes,
  isLoading: false,
  isError: false,
  refetch: vi.fn(),
});

beforeEach(() => {
  vi.clearAllMocks();
  useGetNotesQuery.mockReturnValue(loaded([note()]));
});
```

- Mock `next/navigation`, `sonner`, and each `@/queries/<module>` the page imports. Do not wrap the page in a `QueryClientProvider` or mock `fetch`; the query hooks are the boundary.
- `vi.mock` is hoisted above the imports. A mock factory may only reference a variable through a wrapper function (called at render time) or one created with `vi.hoisted(() => vi.fn())`. Referencing a plain `const` directly in the factory fails with "cannot access before initialization".
- Assert what the page decides: the options passed to the query hook, which mutation is called with which payload, the toast shown, the redirect.
- Reset everything the page reads from outside React in `beforeEach`: search params, `sessionStorage` / `localStorage`, zustand stores.

## Queries on screen

Find elements the way a user would, in this order:

1. Role and accessible name: `screen.getByRole("button", { name: "Tambah Catatan" })`
2. Label: `screen.getByLabelText("Judul")`
3. Visible text: `screen.getByText("Belum ada catatan")`

Scope with `within(...)` when the same text appears in several cards or rows.

No `getByTestId`, no class or tag selectors, no snapshots. If an element cannot be found by role or name, the component is missing an accessible name; add it to the component (`aria-label`, a real `<label>`, a heading) instead of adding a test id.

Use `queryBy...` with `.not.toBeInTheDocument()` to assert absence, and `getBy...` for presence so a missing element fails with a readable error.

## Interaction and async

- Interactions use `fireEvent` (`fireEvent.click`, `fireEvent.change`). Keep one style across the suite.
- For anything that appears after a state update or a resolved promise, use `await screen.findBy...` or `await waitFor(() => expect(...))`. Never `setTimeout` or a fixed delay.
- Forms built with react-hook-form validate asynchronously: submit, then `await` the validation message or the mutation call.
- A shadcn `Select` opens from the keyboard and lists its options in a portal: `fireEvent.keyDown(screen.getByRole("combobox", { name }), { key: "Enter" })`, then click `screen.getByRole("option", { name })`.
- A date picker opens on the current month, so fix the date first with `vi.useFakeTimers({ toFake: ["Date"], now })` and restore it in `afterEach`.

## Mocks and fixtures

- Small fixtures live at the top of the spec as builders with overrides.
- Environment values come from `publicEnv` in `lib/public-env.ts`. Mock that module when a component depends on one; do not write to `process.env` in a spec.
