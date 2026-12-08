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

- Roll cutscenes live in `src/components/game/Cutscene.tsx`, layered by tier with `cs-*` utilities in `src/styles.css`; add detail by adding layers for higher tiers, not new components. Why: keeps rarity = visual complexity in one place.
- Void, Glitch, Fire, Lightning and Frost use theme-specific centers instead of shared stars, petals and diamond frames; scale their own layers with tier. Why: preserves visual identity without changing odds or dedicated anime finales.
- Server-wide events (boosts, weather, announcements, potion storms) live in the single `server_state` row, read live by `src/game/useServerState.ts`; it is written only by `adminCommand` in `src/game/admin.functions.ts` after the `ADMIN_CODE` secret check. Why: the browser must never be able to change shared state or see the admin code.
- Weathers and their traits are data in `src/game/weather.ts`; admin panel styling uses the `adm-*` utilities and weather visuals the `wx-*` utilities in `src/styles.css`. Why: adding a weather is one data entry plus an optional particle shape.
- Never build Tailwind/@utility class names at runtime (e.g. `cs-hp-${side}`); use static class names or inline CSS variables. Why: the scanner drops unseen names, so the styles vanish (the invisible Hollow Purple orbs bug).
- Cutscene audio is synthesized in the browser, unlocked from a roll gesture, and cleaned up when the scene unmounts; persist mute and volume in the game save. Why: keeps sound synchronized without downloads or autoplay failures blocking gameplay.
- Fusion pools and atomic sacrifices live in `src/game/fusion.ts`; fusion-only auras remain in the shared catalogue but are excluded from normal rolls. Why: collection and saves recognize rewards without making them rollable or losing offerings when storage is full.
- Biome definitions and eligibility live in `src/game/biomes.ts`; persist the selected biome locally and filter rolls before RNG checks, keeping biome-only auras in the shared catalogue. Why: exclusive drops cannot leak into other dimensions, while storage and fusion still recognize them.
- Shared gifts use an atomic, bounded event history in server_state, appended only after the admin secret check; apply events only to already-online saves and persist received IDs. Why: rapid gifts must not overwrite each other or replay on reload, and full storage must not lose a gift.
- One-roll potions are armed in the save and consumed at roll start after luck is calculated. Why: they boost exactly one roll, including auto-roll, and cannot disappear when a previous cutscene finishes.
