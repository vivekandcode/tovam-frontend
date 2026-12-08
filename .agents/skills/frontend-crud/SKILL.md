---
name: frontend-crud
description: Build complete frontend CRUD modules (listing page with TanStack Table and pagination, create/edit form with validation, delete confirmation, list refresh after submit) using the project's shared components. Use this skill whenever the user asks to create, add, scaffold or generate a CRUD, a listing/table/grid page, an "add/edit/create form", a delete flow, or an admin/management screen for any entity or resource (users, products, orders, etc.) in a frontend codebase, even if they don't say "CRUD" explicitly. Also use it when extending or fixing an existing CRUD screen (pagination, validation, delete confirmation, form errors).
---

# Frontend CRUD Skill

Build a full CRUD module for one entity: **list page → create/edit form → delete confirmation**, using TanStack Table, shared UI components, consistent validation, and a list that is always fresh after mutations.

Code samples below use React + TypeScript for illustration. TanStack Table has adapters for React, Vue, Solid, Svelte and Angular, so **follow the framework the project already uses** and translate the patterns. Never introduce a new framework or a second UI library.

## Core principles (non-negotiable)

1. **Reuse before creating.** Search the codebase for existing shared components first. Only create what is missing.
2. **No raw form/UI elements in feature code.** Use shared components for buttons, inputs, selects, checkboxes, modals, etc.
3. **TanStack Table for every listing table**, with its built-in pagination model.
4. **Every form has basic validation**, with errors shown next to the field and auto-scroll/focus to the first invalid field.
5. **The list is always fresh** after create, update, or delete.
6. **One shared delete confirmation component**, built on the project's existing modal if there is one.

## Step 0: Discover the project (always do this first)

Before writing code, inspect the repo and note the answers. Do not ask the user for things you can find yourself.

| Question | Where to look |
|---|---|
| Framework, language, router | `package.json`, `src/` layout |
| TanStack packages installed? (`@tanstack/react-table`, `@tanstack/react-query`) | `package.json` |
| Data fetching / API client | existing `api/`, `services/`, `hooks/` |
| Form library (react-hook-form, Formik, vee-validate, Angular forms, etc.) | `package.json`, existing forms |
| Validation library (zod, yup, valibot, etc.) | `package.json`, existing forms |
| Shared components folder | `components/common`, `components/ui`, `shared/`, `components/shared` |
| Existing Button / Input / Select / Modal / Dialog / Table / Pagination / Toast | grep the shared folder |
| Folder and naming conventions for features/pages | look at 1-2 existing feature modules and mirror them |
| Toast / notification system | existing usage after mutations |

If TanStack Table is not installed, install the adapter for the project's framework. If a form or validation library already exists, use it. If none exists, use the framework's idiomatic choice (for React: `react-hook-form` + `zod`) and say so in the final summary.

## Step 1: Audit and create common components

Build this checklist from what you found in Step 0. For each item: **reuse if it exists, create if it does not.** New components go in the project's existing shared folder and follow its naming, styling and export conventions.

| Component | Purpose | Notes |
|---|---|---|
| `Button` | all clickable actions | variants (primary/secondary/danger/ghost), `loading`, `disabled`, `type` |
| `Input` | text, email, number, password, etc. | `label`, `error`, `helperText`, `required`, forwards ref |
| `Textarea` | multiline | same props as Input |
| `Select` | dropdowns | same error/label contract |
| `Checkbox` / `Radio` / `Switch` | toggles | same error/label contract |
| `FormField` (wrapper) | label + control + error message + a11y wiring | the single place that renders error text |
| `Modal` / `Dialog` | overlay container | reuse if present |
| `ConfirmDialog` | delete / destructive confirmation | see Step 5 |
| `DataTable` | generic TanStack Table renderer | see Step 2 |
| `DataTablePagination` | page controls | see Step 2 |
| `Spinner` / `EmptyState` / `ErrorState` | list states | small and reusable |

Rules for new common components:
- Generic and entity-agnostic. No entity names or business logic inside them.
- Every form control accepts `label`, `error`, `required`, `disabled`, and forwards its ref (needed for scroll-to-error).
- Error text is rendered by the component, linked with `aria-describedby`, and the control gets `aria-invalid` when in error.
- Match the project's styling approach (Tailwind, CSS modules, styled-components, design system). Do not mix approaches.

## Step 2: Listing page

Create a page that lists all items of the entity.

**Structure**
- Page header: title + primary "Add <Entity>" `Button` that navigates to the create route.
- `DataTable` driven by TanStack Table.
- `DataTablePagination` below the table.
- Loading, empty, and error states handled explicitly.

**Table rules**
- Define columns with `ColumnDef[]` (memoized / stable reference). Typed to the entity.
- Last column is an **Actions** column: Edit (navigates to edit route) and Delete (opens `ConfirmDialog`). Use shared `Button` components.
- Build one reusable `DataTable<TData>` component that accepts `columns`, `data`, `isLoading`, and pagination props. Reuse it for every entity; do not copy table markup per page.
- Use `flexRender` for header and cell rendering. Use stable `getRowId` (the entity id).

**Pagination rules (use TanStack's pagination model, don't hand-roll)**
- Use TanStack Table's pagination state (`pageIndex`, `pageSize`) and its helpers: `getPaginationRowModel` for client-side data, or `manualPagination: true` + `pageCount`/`rowCount` for server-side data.
- **Default to server-side pagination** when the API supports page/limit (or offset/limit, or cursor). Use client-side only when the API returns the full list and the dataset is small.
- Pagination UI uses the table instance API: `getCanPreviousPage()`, `getCanNextPage()`, `previousPage()`, `nextPage()`, `firstPage()`, `lastPage()`, `setPageIndex()`, `setPageSize()`, `getPageCount()`.
- `DataTablePagination` takes the `table` instance as a prop and shows: current page of total, prev/next (plus first/last), and a page-size selector. It is reused by every listing.
- Keep pagination state in the URL query string (`?page=2&pageSize=20`) if the project's router makes that easy, so refresh and back/forward work. Otherwise keep it in component state.
- Keep previous data visible while the next page loads (e.g. `placeholderData: keepPreviousData` in TanStack Query) to avoid flicker.

**Data fetching**
- Use the project's existing data layer. If TanStack Query is installed, use it with a key like `[entity, 'list', { page, pageSize }]`. Put the key in a small exported helper (`entityKeys.list(params)`, `entityKeys.all`) so mutations can invalidate it (Step 4).
- Put API calls in the project's API/service layer, not in components.

```tsx
const table = useReactTable({
  data: data?.items ?? [],
  columns,
  getRowId: (row) => row.id,
  getCoreRowModel: getCoreRowModel(),
  manualPagination: true,                 // server-side
  rowCount: data?.total ?? 0,
  state: { pagination },
  onPaginationChange: setPagination,
});
```

## Step 3: Create / edit form

One shared form component for create and edit (`<EntityForm mode="create|edit" defaultValues onSubmit />`), rendered by separate create and edit pages/routes. Edit pages load the entity first and show a loading state.

**Always include basic validations.** Define a schema for the entity and derive the rules from the field types:

| Field kind | Minimum validations |
|---|---|
| Required text | required, trimmed, not whitespace-only, min and max length |
| Email | required (if applicable), valid email format |
| Number / price / quantity | valid number, min (and max if sensible), integer if applicable |
| URL | valid URL format |
| Phone / pin / code | pattern or length |
| Select / radio | required selection |
| Date | valid date, and ordering rules between related dates |
| Checkbox (terms) | must be checked when required |
| Password | min length, confirm-match when a confirm field exists |

Use friendly messages ("Name is required", "Price must be at least 0"), not raw library defaults. Mirror any limits the backend enforces. Mark required fields visually via the shared component's `required` prop.

**Validation behavior**
- Validate on submit first. After the first failed submit, re-validate on change so errors clear as the user fixes them.
- Disable the submit button and show its `loading` state while submitting, to prevent double submits.
- Map server-side validation errors (e.g. 422 field errors) onto the matching fields; show unmapped errors in a form-level message or toast.

**Error display + auto-scroll (required)**
- Each field shows its error message directly beneath/next to the control, through the shared `FormField`/control component.
- When submit fails validation, **scroll to and focus the first invalid field** in DOM order. Prefer the form library's built-in focus-on-error (e.g. react-hook-form's `shouldFocusError`); otherwise implement it once as a reusable helper/hook, not per form.
- Scrolling should be smooth and centered, with room for sticky headers.

```tsx
// reusable helper: call it from the form's onInvalid handler
export function scrollToFirstError(container: HTMLElement | null) {
  const el = container?.querySelector<HTMLElement>('[aria-invalid="true"]');
  if (!el) return;
  el.scrollIntoView({ behavior: 'smooth', block: 'center' });
  el.focus({ preventScroll: true });
}
```

Controls must therefore expose `aria-invalid="true"` (and forward refs) when they have an error. Avoid depending on CSS class names for this.

**Form UX**
- Cancel `Button` returns to the list without saving. Warn about unsaved changes only if the project already has that pattern.
- Use correct `type`, `autoComplete`, `inputMode` attributes on inputs.

## Step 4: Keep the list fresh after submit

After a successful create or update, the listing must show the new data when the user lands on it. Do all of the following:

1. Invalidate/refetch the entity's list query (`queryClient.invalidateQueries({ queryKey: entityKeys.all })` or the project's equivalent). If there is no query cache, make the list page refetch on mount. Never rely on a stale in-memory list.
2. Also invalidate the single-item (detail) query on update.
3. Then redirect to the listing page. Run invalidation before or together with navigation so the list never flashes old data.
4. Show a success toast using the project's notification system.
5. Page behavior: after **create**, land on page 1 (new items usually appear first or the user expects to see them). After **update**, return to the same page the user came from when practical (pagination in the URL makes this easy).

Implement this inside a mutation hook (`useCreateEntity`, `useUpdateEntity`, `useDeleteEntity`) so the behavior lives in one place per entity.

## Step 5: Delete confirmation

- Build or reuse a single `ConfirmDialog` component. **If the project has a common `Modal`/`Dialog` component, compose `ConfirmDialog` from it.** Do not create a second modal implementation, and do not use `window.confirm`.
- Props: `open`, `title`, `message` (or `description`), `confirmLabel` (default "Delete"), `cancelLabel` (default "Cancel"), `variant` (danger by default), `isLoading`, `onConfirm`, `onCancel`.
- Built with shared `Button`s: confirm uses the danger variant and shows `loading` while the request is in flight. The dialog stays open until the request settles, and closes on success.
- Accessibility: focus moves into the dialog, ESC and overlay click cancel (unless loading), focus returns to the trigger on close.
- Every delete action in the app (list row action, detail page, bulk delete) uses this same component. The message should name the item ("Delete 'Acme Ltd'? This can't be undone.").
- After a successful delete: toast, invalidate the list query, and handle the edge case where the **last item on the current page was deleted** by moving to the previous page (or page 1) so the user doesn't see an empty page.

## Step 6: File layout

Mirror the project's conventions. If there is no convention, use:

```
src/
  components/common/        # Button, Input, Select, FormField, Modal, ConfirmDialog, DataTable, DataTablePagination
  features/<entity>/
    api.ts                  # API calls
    queries.ts              # query keys + query/mutation hooks
    schema.ts               # validation schema + types
    <Entity>ListPage.tsx
    <Entity>CreatePage.tsx
    <Entity>EditPage.tsx
    <Entity>Form.tsx
    columns.tsx             # TanStack column definitions
```

Also register routes (list, create, edit) and add a navigation entry if the app has a sidebar/menu.

## Workflow summary

1. Discover conventions and existing components (Step 0).
2. Create only the missing common components (Step 1).
3. Build API layer, schema, query keys and mutation hooks.
4. Build the listing page with `DataTable` + pagination (Step 2).
5. Build the form with validation and scroll-to-error (Step 3).
6. Wire mutations so the list refreshes and redirects (Step 4).
7. Wire delete via `ConfirmDialog` (Step 5).
8. Register routes/navigation.
9. Run the project's type-check, lint and build; fix everything you introduced.

## Final checklist (verify before finishing)

- [ ] No raw `<button>`, `<input>`, `<select>`, `<textarea>` in feature code, only shared components
- [ ] Listing uses TanStack Table with TanStack's pagination model (page, size, prev/next, page count)
- [ ] Loading, empty and error states exist on the list
- [ ] Form has required/format/length/range validations appropriate to each field
- [ ] Errors render next to the field; first invalid field is scrolled into view and focused on failed submit
- [ ] Submit button prevents double submit and shows loading
- [ ] Successful create/update invalidates the list, redirects to the listing and shows a toast
- [ ] Delete uses the shared `ConfirmDialog` (built on the existing modal if one exists)
- [ ] Deleting the last item on a page doesn't leave an empty page
- [ ] No duplicated components; nothing entity-specific inside common components
- [ ] Type-check, lint and build pass

## Final response to the user

Keep it short. List: files created/changed, which common components were **reused** vs **newly created**, any libraries installed, assumptions made (e.g. server-side pagination, API shape), and anything the user should confirm (API contract, field validation limits).

## Things to avoid

- Hand-rolled pagination logic or custom page-number math when TanStack provides it
- Copy-pasting table or form markup across entities instead of reusing `DataTable` / `FormField`
- Validation that only exists on the server, or errors shown only in a toast
- Navigating to the list without refreshing its data
- `window.confirm` / `alert` for deletes, or a second modal system
- Adding a new styling system, UI library or form library when the project already has one