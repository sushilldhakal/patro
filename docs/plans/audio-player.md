# Plan: full audio player and playlists (phone app + web)

Status: built 2026-12-07 (local commit on main, not pushed, no OTA, server not deployed). What shipped and what was left out is under "Built" at the end.

## What the owner asked for

A player like YouTube Music's, for scripture recitations (documents: Upanishads, Gita, stotras…):

- The small bar (mini player) stays as it is today.
- Pulling the bar up (or tapping it) opens a **full player**.
- Where YouTube Music has **Lyrics**, we show **Shloka**: the verse playing now, with its meaning.
- **Share** the shloka.
- **Save** to the reader's own playlists, like YouTube Music's "Save to playlist". **Only for signed-in users.** Guests see a sign-in prompt.
- Same on the phone app (iPhone, iPad, iPhone Duo, Android) and the web.

## What exists today (read these first)

| Piece | Phone app | Web |
| --- | --- | --- |
| Mini bar on other pages | `apps/mobile/components/documents/GlobalAudioBar.tsx` | `apps/web/src/components/documents/DocumentMiniPlayer.tsx` |
| Bar drawn on a document page | `apps/mobile/components/documents/PlaybackBar.tsx` | same name, in the web's documents folder |
| One recording for the whole app | `apps/mobile/lib/audio-session.ts`, `apps/mobile/lib/documents/use-document-audio.ts` | `apps/web/src/lib/document-audio-session.ts` (`useAudioSession`, `useAudioEngine`, `closeDocumentAudio`) + `DocumentAudioHost.tsx` |
| Verse text + meaning + commentary | `packages/features/src/documents/use-shloka-card.ts` (shared) | same |
| Audio files | R2, short-lived signed links (see the memory note on R2 audio signed links) | same |

Mounted in the web's root layout in `apps/web/src/router.tsx` (`DocumentAudioHost`, `DocumentMiniPlayer`).

Playback has two modes: the whole chapter's recording (`fullAudio`), or verse by verse (`versePlayer`, `activeShloka`).

## The design

1. **Mini bar** above the bottom tab bar: title, slider, play/pause, close. Tap it or drag it up → full player.
2. **Full player**, slides up over the page; drag down to return to the mini bar:
   - the document's cover picture, its title, and the chapter or verse below;
   - the slider with times; previous / play / next, repeat, speed;
   - an action row: **Shloka** · **Share** · **Save** · **Download** (app only, if offline audio exists).
3. **Shloka sheet** (in place of Lyrics): the current verse in Devanagari, its meaning in the reader's language (Nepali or English), then the next verses. It follows playback (the `activeShloka` in verse mode; for whole-chapter audio, follow verse timings if we have them, otherwise show the chapter's verses with the current one picked by hand).
4. **Share**: the verse text + meaning + a link to the verse page (`/documents/<slug>/<chapter>` plus the verse).
5. **Up next**: pull up further to see the queue: the rest of the chapter, or the playlist being played.
6. **Playlists (signed-in only)**:
   - "Save" opens "Save to playlist": the user's playlists with ticks, and "New playlist".
   - An item is a chapter recording or a single verse (`{ document_slug, chapter, verse_label? }`).
   - A **Playlists** page under the Tools hub (both apps; add it to `apps/mobile/lib/nav-hubs.ts` and `apps/web/src/lib/nav-hubs.ts` in the same place) lists, plays, renames, reorders and deletes playlists.
7. **Server (Rust, `apps/rust`)**: a `playlists` table and a `playlist_items` table (owner = account), plus signed-in endpoints: list, create, rename, delete, add an item, remove an item, reorder. Follow how `/watchlist` is done (it is the closest existing per-account list). **Production deploy only after the owner says yes.**

## How to build it

- Put the player screen and the Shloka sheet in the shared packages (`packages/features` for the hooks, `packages/ui/src/kit` for the drawing), so the app and the web show the same thing. Each app keeps only its own gesture/sheet code.
- Order: (1) mini bar → full player with the drag; (2) Shloka sheet + Share; (3) playlists: Rust tables + endpoints + api-client + Save sheet + Playlists page; (4) check on iPhone, iPad, iPhone Duo (folded and open), Android, and the web at phone and desktop widths.
- Keep to the house rules: one page header, one tab design, the floating bar never changes, no third-party names in shown text, Nepali and English strings in `packages/i18n/src/strings.ts` then `npm run i18n`.

## Watch out

- Another session had uncommitted audio work for the Learn pages (`DayChapterPlayer.tsx`, `DayChapterChrome.tsx`, `chapter-tracks.ts`, `solar-chapters.ts`). Do not touch or commit those files; build around them.
- Never push, OTA or deploy without the owner's yes. Commit only your own files.
- The web's static data host only allows www.vedicpatro.com (CORS), so some data never loads on localhost.

## Built (2026-12-07)

- **Shared:** `packages/features/src/documents/use-full-player.ts` (current verse, up next, share text, save item, open/close store), `playlists.ts` (account store, `usePlaylistsSync`, `playPlaylistItem` + `usePlayOnArrival`), tests in `packages/features/test/playlists.test.ts`. Drawing: `packages/ui/src/kit/player/Player.tsx` (`FullPlayer`, `SavePlaylistSheet`, `PlaylistsView`), one file for both apps on the kit's `Sheet`.
- **App:** `components/documents/FullPlayerHost.tsx` at the root; the bar's title (mini bar and the document page's own bar) opens the full player; `app/playlists.tsx`; Tools hub link.
- **Web:** `components/documents/DocumentFullPlayer.tsx` in the root layout (also loads the account's playlists); `pages/Playlists.tsx` at `/playlists`; Tools hub link.
- **Server:** one `user_playlists` row per account holding every playlist as JSON, `GET /playlists` → `{playlists}` and `PUT /playlists` replacing them all, exactly like `/watchlist` (not two tables and seven endpoints: the app owns names, order and ids, so one checked write covers create / rename / delete / add / remove / reorder). Not deployed.
- The player is a full-screen panel, not a sheet: a pull up on the mini bar raises it under the finger and the bar fades (app: `kit/player/native/PlayerShell.tsx` + the shared `playerProgress` value the bar's pan writes; web: `web/PlayerShell.tsx` slides and drags down). Shloka shows the verse with its meaning folded; Up next is the handle at the foot. Share: the system share sheet in the app; on the web a sheet with Copy link, Copy the shloka, Share with other apps.
- A playlist row opens its page and starts it there (the verse's clip, its place in the full recording, or the whole chapter).

Left out, on purpose (add when asked): repeat and speed (neither engine has them yet), Download, the document cover picture (the session does not carry `cover_image_url`; a headphones tile stands in), playing a whole playlist one item after another, and verse-follow for Rigveda sukta files (no verse times: the panel lists that sukta's verses).
