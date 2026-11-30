<!-- LOVABLE:BEGIN -->

> [!IMPORTANT]
> This project is connected to [Lovable](https://lovable.dev). Avoid rewriting
> published git history — force pushing, or rebasing/amending/squashing commits
> that are already pushed — as it rewrites history on Lovable's side and the
> user will likely lose their project history.
>
> Commits you push to the connected branch sync back to Lovable and show up in
> the editor, so keep the branch in a working state.

## What Lovable manages

Rules outside this block are the project's own. Change the pieces below in
Lovable, not by hand. With the [Lovable MCP](https://mcp.lovable.dev)
connected, `send_message` asks Lovable to do it; otherwise ask the user to
use the editor.

- **Database.** Do not add or edit `supabase/migrations/` or `drizzle/`.
  Ask Lovable to change the schema.
- **Generated files.** Do not edit a file whose header says it is automatically
  generated.
- **AI gateway.** Keep model calls on Lovable's gateway, and keep
  `LOVABLE_API_KEY` out of browser code.
- **Connectors.** Lovable provides native connectors. `list_connectors` shows
  which are enabled; `add_connector` only returns the dashboard link. When a
  connector is enabled, calls go through the connector gateway and need
  `LOVABLE_API_KEY`. When Lovable does not provide one, users can bring their
  own key and store it in Secrets.
- **Secrets.** Lovable manages them. Do not put secret values in the repo.

<!-- LOVABLE:END -->

## Application architecture

- Backend is fully local: **Prisma + MySQL (Laragon)**, self-managed cookie sessions. Supabase is no longer used.
- Server-only helpers live in `src/server/` (`db.ts`, `auth.ts`, `products.ts`). Files containing `createServerFn` live in `src/lib/fns/` (must NOT be under `src/server/**`, which the build blocks from the client bundle).
- Authorization is enforced in each server function (`requireUser` / `requireAdmin`); a route guard alone is not authorization.
- Pricing is tiered (satuan vs grosir by quantity) and computed server-side during checkout inside a Prisma transaction; never trust client totals.
- Estimate duration is derived from quantity (`estimateOf`) and stored on the order.
- Uploaded design/proof files are written to `public/uploads/<userId>/`; paths are owner-prefixed and validated server-side.

## Local setup

1. Start MySQL (Laragon), create DB `schizo`, set `DATABASE_URL` in `.env`.
2. `npm run db:migrate` then `npm run db:seed` (seeds products + admin `iqbalcholvin03@gmail.com` / `admin12345`).
3. `npm run dev`. Change the seeded admin password after first login.

