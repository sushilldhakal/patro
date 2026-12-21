import { useEffect, useState, type ComponentType, type ReactNode } from "react";
import { cn } from "@vedic-patro/design-tokens/cn";
import { documentsClasses } from "@vedic-patro/design-tokens/classes/documents-classes";
import { PLAYLIST_LIMITS, usePlaybackBar, useFullPlayer, usePlaylists, type PlaylistItem } from "@vedic-patro/features/documents";
import { Box, Button, Icon, Input, Pressable, Sheet, Text } from "@vedic-patro/ui";
import { useLocale } from "@vedic-patro/i18n/react";
import type { Shloka } from "@vedic-patro/api-client";
import type { PlaybackBarProps, PlaybackSeekArgs } from "../jyotish/contract";
import { iconBookOpen, iconCheck, iconChevronDown, iconChevronUp, iconHeadphones, iconListMusic, iconPause, iconPlay, iconPlus, iconScrollText, iconSkipBack, iconSkipForward } from "../jyotish/icons";
import { iconBookmark, iconCopy, iconListPlus, iconRepeat, iconRepeatOne, iconShare, iconTrash } from "./icons";

/** What the platform frame hands the player: the part a drag pulls down, a scrolling area, and the
 *  wrapper of the item that area brings into view (the verse sounding now). */
export type PlayerSlots = {
  DragArea: ComponentType<{ children: ReactNode }>;
  Scroll: ComponentType<{ children: ReactNode }>;
  Focus: ComponentType<{ children: ReactNode }>;
};

/** The frame each platform draws (native/PlayerShell, web/PlayerShell): the whole screen, sliding with the finger. */
export type PlayerShellProps = {
  open: boolean;
  onClose: () => void;
  /** App: the safe-area insets (the kit cannot read them). */
  insetTop?: number;
  insetBottom?: number;
  children: (slots: PlayerSlots) => ReactNode;
};

/**
 * The full player: the mini bar pulled up, laid out like a music app. The picture, the title, a row
 * of chips (Shloka · Save · Share · back to the text), the slider and the transport, and "Up next"
 * at the foot. Shloka swaps the picture for the verse sounding now (its meaning folded away until
 * asked for); Up next swaps it for the verses after it.
 */
export type FullPlayerProps = Pick<
  PlaybackBarProps,
  | "mode"
  | "hasFullRecording"
  | "hasSuktaAudio"
  | "suktaNumber"
  | "suktaLabel"
  | "documentTitle"
  | "chapterTitle"
  | "onStartFull"
  | "onPlayThrough"
  | "fullPlaying"
  | "fullCurrentTime"
  | "fullDuration"
  | "onToggleFull"
  | "onSeekFull"
  | "activeShloka"
  | "versePlaying"
  | "verseCurrentTime"
  | "verseDuration"
  | "hasNext"
  | "hasPrev"
  | "onToggleVerse"
  | "onNext"
  | "onPrev"
  | "hasPrevFull"
  | "hasNextFull"
  | "onPrevFull"
  | "onNextFull"
> & {
  slots: PlayerSlots;
  /** The chevron: back down to the mini bar. */
  onCollapse: () => void;
  /** The session's verses, and the page they belong to. */
  shlokas: Shloka[];
  route: string;
  /** A verse in "Up next" was pressed. */
  onPlayShloka: (id: number) => void;
  onShare: (share: { text: string; url: string }) => void;
  onSave: (item: PlaylistItem) => void;
  onOpenText: () => void;
  /** Each app's slider (the app's native one, the website's range input). */
  renderSeek: (args: PlaybackSeekArgs) => ReactNode;
  /** Verse queue repeat (off, whole queue, this verse); the button shows while verses play. */
  repeat?: PlaylistRepeat;
  onRepeat?: () => void;
};

type View = "art" | "shloka" | "queue";

export function FullPlayer(props: FullPlayerProps) {
  const { t } = useLocale();
  const { DragArea, Scroll } = props.slots;
  const [view, setView] = useState<View>("art");
  const bar = usePlaybackBar({
    mode: props.mode,
    hasFullRecording: props.hasFullRecording,
    hasSuktaAudio: props.hasSuktaAudio,
    suktaNumber: props.suktaNumber,
    suktaLabel: props.suktaLabel,
    documentTitle: props.documentTitle,
    chapterTitle: props.chapterTitle,
    canPlayThrough: Boolean(props.onPlayThrough),
    full: { playing: props.fullPlaying, currentTime: props.fullCurrentTime, duration: props.fullDuration },
    verse: { playing: props.versePlaying, currentTime: props.verseCurrentTime, duration: props.verseDuration },
    activeShloka: props.activeShloka,
  });
  const player = useFullPlayer({
    shlokas: props.shlokas,
    activeShloka: props.activeShloka,
    mode: props.mode,
    fullCurrentTime: props.fullCurrentTime,
    hasFullRecording: props.hasFullRecording,
    suktaNumber: props.suktaNumber,
    documentTitle: props.documentTitle,
    chapterTitle: props.chapterTitle,
    route: props.route,
  });
  const { copy } = player;
  const full = bar.face === "full";
  const verse = bar.face === "verse";
  const playing = full ? bar.full.playing : verse && bar.verse.playing;
  const toggle = full ? props.onToggleFull : verse ? props.onToggleVerse : bar.idle.startsFull ? props.onStartFull : () => props.onPlayThrough?.();
  const heading = full ? bar.full.heading : verse ? bar.verse.title : player.title;
  const times = full ? bar.full : verse && bar.verse.hasClip ? bar.verse : null;
  const flip = (next: View) => setView((v) => (v === next ? "art" : next));

  return (
    <Box className="min-h-0 flex-1 flex-col px-5">
      <DragArea>
        <Box className="flex flex-row items-center gap-2 py-2" nativeClassName="flex-row items-center">
          <Pressable onPress={props.onCollapse} label={copy.collapse} className="flex size-11 items-center justify-center rounded-full" nativeClassName="items-center justify-center">
            <Icon node={iconChevronDown} size={28} />
          </Pressable>
          <Text className="min-w-0 flex-1 text-center text-sm font-semibold text-muted-foreground" numberOfLines={1}>
            {player.title}
          </Text>
          <Pressable onPress={props.onOpenText} label={copy.openText} className="flex size-11 items-center justify-center rounded-full" nativeClassName="items-center justify-center">
            <Icon node={iconBookOpen} size={22} />
          </Pressable>
        </Box>
        {view === "art" ? (
          <Box className="mt-4 flex aspect-square w-full items-center justify-center rounded-3xl bg-ill-brand-blue-pressed" nativeClassName="items-center justify-center">
            <Icon node={iconHeadphones} size={96} tone="onBrand" />
          </Box>
        ) : null}
      </DragArea>

      {view === "art" ? <Box className="min-h-4 flex-1" /> : null}
      {view === "shloka" ? (
        <Scroll>
          <ShlokaPanel player={player} Focus={props.slots.Focus} onPlay={props.onPlayShloka} />
        </Scroll>
      ) : null}
      {view === "queue" ? (
        <Scroll>
          <QueuePanel player={player} onPlay={props.onPlayShloka} />
        </Scroll>
      ) : null}

      <Box className="mt-4 flex-col">
        <Text className="text-2xl font-bold text-foreground" numberOfLines={2}>
          {heading}
        </Text>
        {player.subtitle && player.subtitle !== heading ? <Text className="mt-0.5 text-base text-muted-foreground">{player.subtitle}</Text> : null}
      </Box>

      <Box className="mt-4 flex flex-row gap-2" nativeClassName="flex-row">
        <Chip icon={iconScrollText} label={copy.shloka} selected={view === "shloka"} onPress={() => flip("shloka")} />
        {player.item ? <Chip icon={iconListPlus} label={copy.save} onPress={() => player.item && props.onSave(player.item)} /> : null}
        <Chip icon={iconShare} label={copy.share} onPress={() => props.onShare(player.share)} />
      </Box>

      <Box className="mt-5 flex-col">
        {full ? (
          props.renderSeek({ value: props.fullCurrentTime, max: props.fullDuration || 1, fillPct: bar.full.fillPct, label: bar.copy.seek, onChange: props.onSeekFull })
        ) : (
          <Box className="my-2.5 h-1 overflow-hidden rounded-full bg-muted">
            <Box className="h-full bg-foreground" widthPercent={verse ? bar.verse.fillPct : 0} />
          </Box>
        )}
        {/* With the slider, a gap keeps the times clear of the iOS thumb, which stands taller than its track. */}
        <Box className={cn("flex flex-row justify-between", full && "mt-1.5")} nativeClassName={cn("flex-row justify-between", full && "mt-3.5")}>
          <Text className="text-xs tabular-nums text-muted-foreground">{times?.current ?? ""}</Text>
          <Text className="text-xs tabular-nums text-muted-foreground">{times?.total ?? ""}</Text>
        </Box>
      </Box>

      <Box className={cn("mt-3 flex flex-row items-center justify-center", verse && props.onRepeat ? "gap-6" : "gap-10")} nativeClassName="flex-row items-center justify-center">
        {/* Keeps play centred against the repeat button on the right. */}
        {verse && props.onRepeat ? <Box className="size-9" /> : null}
        <RoundButton
          icon={iconSkipBack}
          label={verse ? bar.copy.prevVerse : bar.copy.prevTrack}
          disabled={verse ? !props.hasPrev : !full || !props.hasPrevFull}
          onPress={verse ? props.onPrev : props.onPrevFull}
        />
        <Pressable
          onPress={toggle}
          disabled={verse && !bar.verse.hasClip}
          label={full ? bar.full.toggleLabel : verse ? bar.verse.toggleLabel : bar.idle.title}
          className="flex size-20 items-center justify-center rounded-full bg-primary"
          nativeClassName="items-center justify-center"
        >
          <Icon node={playing ? iconPause : iconPlay} size={34} tone="onPrimary" filled />
        </Pressable>
        <RoundButton
          icon={iconSkipForward}
          label={verse ? bar.copy.nextVerse : bar.copy.nextTrack}
          disabled={verse ? !props.hasNext : !full || !props.hasNextFull}
          onPress={verse ? props.onNext : props.onNextFull}
        />
        {verse && props.onRepeat ? (
          <SmallButton
            icon={props.repeat === "single" ? iconRepeatOne : iconRepeat}
            label={t(props.repeat === "all" ? "playlists.repeat_all" : props.repeat === "single" ? "playlists.repeat_one" : "playlists.repeat_off")}
            active={props.repeat != null && props.repeat !== "none"}
            onPress={props.onRepeat}
          />
        ) : null}
      </Box>

      {/* The foot: like a music app's "Your queue" handle. */}
      <Pressable onPress={() => flip("queue")} label={copy.upNext} selected={view === "queue"} className="mt-4 flex flex-col items-center gap-1.5 pb-2 pt-1" nativeClassName="items-center">
        <Box className="h-1 w-10 rounded-full bg-muted-foreground/40" />
        <Text className={cn("text-sm font-semibold", view === "queue" ? "text-foreground" : "text-muted-foreground")}>{copy.upNext}</Text>
      </Pressable>
    </Box>
  );
}

/** The verse sounding now; its meaning stays folded until the reader opens it. */
/** Every verse of the recording, the one sounding marked and kept in view; a tap on another plays it. */
function ShlokaPanel({ player, Focus, onPlay }: { player: ReturnType<typeof useFullPlayer>; Focus: PlayerSlots["Focus"]; onPlay: (id: number) => void }) {
  const { current, verses, copy } = player;
  // Meanings stay folded until asked for, one verse at a time or several.
  const [openMeanings, setOpenMeanings] = useState<ReadonlySet<number>>(() => new Set());
  const toggle = (id: number) =>
    setOpenMeanings((was) => {
      const next = new Set(was);
      if (!next.delete(id)) next.add(id);
      return next;
    });
  return (
    <Box className="mt-4 flex-col gap-2">
      {current ? null : <Text className="text-sm text-muted-foreground">{copy.noVerse}</Text>}
      {verses.map((v) => {
        const now = v.id === current?.id;
        const open = openMeanings.has(v.id);
        const body = (
          <Box className={cn("flex-col gap-2 rounded-2xl p-3", now && "bg-muted")}>
            <Box className="flex flex-row items-center gap-2" nativeClassName="flex-row items-center">
              <Text className={cn("min-w-0 flex-1 text-sm font-semibold", now ? "text-primary" : "text-secondary")}>{v.label}</Text>
              {now ? null : (
                <Pressable onPress={() => onPlay(v.id)} disabled={!v.canPlay} label={`${v.label} · ${copy.playVerse}`} className={cn("flex size-9 items-center justify-center rounded-full", !v.canPlay && "opacity-30")} nativeClassName="items-center justify-center">
                  <Icon node={iconPlay} size={18} filled />
                </Pressable>
              )}
            </Box>
            <Text className={cn(documentsClasses.verseText, !now && "text-muted-foreground")}>{v.sanskrit}</Text>
            {v.meaning ? (
              <>
                <Pressable onPress={() => toggle(v.id)} label={copy.meaning} selected={open} className="flex flex-row items-center gap-1 self-start py-1" nativeClassName="flex-row items-center">
                  <Text className="text-sm font-semibold text-muted-foreground">{copy.meaning}</Text>
                  <Icon node={open ? iconChevronUp : iconChevronDown} size={16} tone="muted" />
                </Pressable>
                {open ? <Text className="text-base leading-relaxed text-foreground">{v.meaning}</Text> : null}
              </>
            ) : null}
          </Box>
        );
        return now ? <Focus key={v.id}>{body}</Focus> : <Box key={v.id}>{body}</Box>;
      })}
    </Box>
  );
}

/** The verses after the one sounding; a tap plays one. */
function QueuePanel({ player, onPlay }: { player: ReturnType<typeof useFullPlayer>; onPlay: (id: number) => void }) {
  return (
    <Box className="mt-3 flex-col gap-1">
      {player.upcoming.map((v) => (
        <Pressable key={v.id} onPress={() => onPlay(v.id)} disabled={!v.canPlay} label={v.label} className={cn("flex flex-row items-center gap-3 rounded-xl py-2", !v.canPlay && "opacity-50")} nativeClassName="flex-row items-center">
          <Box className="flex size-12 items-center justify-center rounded-lg bg-ill-brand-blue-pressed" nativeClassName="items-center justify-center">
            <Icon node={iconListMusic} size={18} tone="onBrand" />
          </Box>
          <Box className="min-w-0 flex-1 flex-col">
            <Text className="text-sm font-semibold text-foreground">{v.label}</Text>
            <Text className="font-vedic text-sm text-muted-foreground" numberOfLines={1}>
              {v.sanskrit}
            </Text>
          </Box>
        </Pressable>
      ))}
    </Box>
  );
}

function RoundButton({ icon, label, disabled, onPress }: { icon: typeof iconPlay; label: string; disabled?: boolean; onPress?: () => void }) {
  const off = disabled || !onPress;
  return (
    <Pressable onPress={onPress} disabled={off} label={label} className={cn("flex size-14 items-center justify-center rounded-full", off && "opacity-30")} nativeClassName="items-center justify-center">
      <Icon node={icon} size={32} filled />
    </Pressable>
  );
}

/** A rounded chip under the title, like a music app's Lyrics / Save / Share row. */
function Chip({ icon, label, selected, onPress }: { icon: typeof iconPlay; label: string; selected?: boolean; onPress: () => void }) {
  return (
    <Pressable
      onPress={onPress}
      label={label}
      selected={selected}
      className={cn("flex h-10 flex-row items-center gap-2 rounded-full px-4", selected ? "bg-primary" : "bg-muted")}
      nativeClassName="flex-row items-center"
    >
      <Icon node={icon} size={18} tone={selected ? "onPrimary" : "foreground"} />
      <Text className={cn("text-sm font-semibold", selected ? "text-primary-foreground" : "text-foreground")}>{label}</Text>
    </Pressable>
  );
}

export type ShareSheetProps = {
  /** What to share; the sheet is closed while it is null. */
  share: { text: string; url: string } | null;
  onClose: () => void;
  /** Puts text on the clipboard. */
  onCopy: (text: string) => Promise<void>;
  /** The system's share sheet, where there is one. */
  onShareApps?: (share: { text: string; url: string }) => void;
};

/** Share: copy the link, copy the verse with its meaning, or hand it to another app. */
export function ShareSheet({ share, onClose, onCopy, onShareApps }: ShareSheetProps) {
  const { t } = useLocale();
  const [copied, setCopied] = useState<"link" | "text" | null>(null);
  useEffect(() => setCopied(null), [share]);
  const copy = (what: "link" | "text") => {
    if (!share) return;
    void onCopy(what === "link" ? share.url : `${share.text}\n\n${share.url}`).then(
      () => setCopied(what),
      () => setCopied(null),
    );
  };
  const row = (key: string, icon: typeof iconPlay, label: string, onPress: () => void, done?: boolean) => (
    <Pressable key={key} onPress={onPress} label={label} className="flex flex-row items-center gap-4 rounded-xl py-2.5" nativeClassName="flex-row items-center">
      <Box className="flex size-12 items-center justify-center rounded-full bg-muted" nativeClassName="items-center justify-center">
        <Icon node={done ? iconCheck : icon} size={20} tone={done ? "success" : "foreground"} />
      </Box>
      <Text className="text-base text-foreground">{done ? t("documents.player_copied") : label}</Text>
    </Pressable>
  );
  return (
    <Sheet open={share != null} onClose={onClose} title={t("documents.player_share")} closeLabel={t("common.done")}>
      <Box className="flex-col gap-1 pb-4">
        {row("link", iconCopy, t("documents.share_copy_link"), () => copy("link"), copied === "link")}
        {row("text", iconScrollText, t("documents.share_copy_text"), () => copy("text"), copied === "text")}
        {onShareApps && share ? row("apps", iconShare, t("documents.share_other_apps"), () => onShareApps(share)) : null}
      </Box>
    </Sheet>
  );
}

export type SavePlaylistSheetProps = {
  /** What to save; the sheet is closed while it is null. */
  item: PlaylistItem | null;
  onClose: () => void;
  signedIn: boolean;
  onSignIn: () => void;
};

/**
 * "Save to playlist", like a music app's: "+ New playlist" first (it opens the name field), then each
 * playlist with its tile, name, count and a bookmark that fills when this item is in it; Done at the foot.
 * Guests are asked to sign in.
 */
/** The playlist name box (the shared Input has no look of its own). */
const nameField = "h-11 w-full rounded-xl border border-border bg-background px-3 text-base text-foreground";

/** What the reader must know about the account copy: the last save failed, or there is no room left. */
function PlaylistNotice({ store, limitHit = false }: { store: ReturnType<typeof usePlaylists>; limitHit?: boolean }) {
  const { t, digits } = useLocale();
  const text =
    store.sync === "save-failed"
      ? t("playlists.save_failed")
      : store.full || limitHit
        ? t("playlists.limit", { lists: digits(PLAYLIST_LIMITS.lists), items: digits(PLAYLIST_LIMITS.items) })
        : null;
  return text ? <Text className="text-sm font-medium text-destructive">{text}</Text> : null;
}

export function SavePlaylistSheet({ item, onClose, signedIn, onSignIn }: SavePlaylistSheetProps) {
  const { t, digits } = useLocale();
  const store = usePlaylists();
  const [limitHit, setLimitHit] = useState(false);
  const [naming, setNaming] = useState(false);
  const [name, setName] = useState("");
  const create = () => {
    if (!item || !name.trim()) return;
    store.create(name, item);
    setName("");
    setNaming(false);
  };
  const close = () => {
    setNaming(false);
    setName("");
    setLimitHit(false);
    onClose();
  };
  const tile = "flex size-14 items-center justify-center rounded-lg";
  const row = "flex flex-row items-center gap-4 py-2";
  return (
    <Sheet open={item != null} onClose={close} title={t("playlists.save_to")} closeLabel={t("common.done")}>
      {!signedIn ? (
        <Box className="flex-col gap-3 pb-4">
          <Text className="text-base text-foreground">{t("playlists.sign_in")}</Text>
          <Button label={t("auth.sign_in")} onPress={onSignIn} />
        </Box>
      ) : store.lists == null ? (
        <Text className="pb-4 text-sm text-muted-foreground">{t(store.sync === "load-failed" ? "playlists.load_failed" : "playlists.loading")}</Text>
      ) : (
        <Box className="flex-col gap-1 pb-4">
          <PlaylistNotice store={store} limitHit={limitHit} />
          {store.full ? null : (
            <Pressable onPress={() => setNaming((v) => !v)} label={t("playlists.new")} className={row} nativeClassName="flex-row items-center">
              <Box className={cn(tile, "border border-border bg-background")} nativeClassName="items-center justify-center">
                <Icon node={iconPlus} size="md" tone="foreground" />
              </Box>
              <Text className="min-w-0 flex-1 text-base text-foreground">{t("playlists.new")}</Text>
            </Pressable>
          )}
          {naming && !store.full ? (
            <Box className="flex flex-row items-center gap-2 pb-2" nativeClassName="flex-row items-center">
              <Box className="min-w-0 flex-1">
                <Input value={name} onChange={setName} onSubmit={create} autoFocus placeholder={t("playlists.name")} label={t("playlists.name")} className={nameField} />
              </Box>
              <Button label={t("playlists.create")} onPress={create} disabled={!name.trim()} />
            </Box>
          ) : null}
          {item
            ? store.lists.map((p) => {
                const on = store.has(p.id, item);
                return (
                  <Pressable key={p.id} onPress={() => setLimitHit(!store.toggle(p.id, item))} role="checkbox" selected={on} label={p.name} className={row} nativeClassName="flex-row items-center">
                    <Box className={cn(tile, "bg-secondary")} nativeClassName="items-center justify-center">
                      <Icon node={iconListMusic} size="md" tone="onSecondary" />
                    </Box>
                    <Box className="min-w-0 flex-1 flex-col gap-0.5">
                      <Text className="text-base text-foreground" numberOfLines={1}>
                        {p.name}
                      </Text>
                      <Text className="text-sm text-muted-foreground">{t("playlists.count", { count: digits(p.items.length) })}</Text>
                    </Box>
                    <Icon node={iconBookmark} size="md" tone={on ? "primary" : "foreground"} filled={on} />
                  </Pressable>
                );
              })
            : null}
          <Box className="mt-4">
            <Button label={t("common.done")} variant="outline" onPress={close} className="w-full rounded-full" />
          </Box>
        </Box>
      )}
    </Sheet>
  );
}

export type PlaylistRepeat = "none" | "all" | "single";

export type PlaylistsViewProps = {
  signedIn: boolean;
  onSignIn: () => void;
  /** A row was pressed: play the list from that item (the app), or open its page and play it there (the website). */
  onPlay: (item: PlaylistItem, index: number, playlistId: string) => void;
  /** Play a whole list from its first item; shows a play button on each list. */
  onPlayAll?: (playlistId: string) => void;
  /** The list sounding now, its item, and whether it is playing. */
  now?: { playlistId: string; index: number | null; playing: boolean } | null;
  /** Pause or resume the list sounding now. */
  onToggle?: () => void;
  repeat?: PlaylistRepeat;
  onRepeat?: () => void;
};

/** The Playlists page: every playlist, open one to play, reorder or remove its items, rename or delete it. */
export function PlaylistsView({ signedIn, onSignIn, onPlay, onPlayAll, now, onToggle, repeat = "none", onRepeat }: PlaylistsViewProps) {
  const { t, digits } = useLocale();
  const store = usePlaylists();
  const [openId, setOpenId] = useState<string | null>(null);
  const [renaming, setRenaming] = useState<{ id: string; name: string } | null>(null);
  const [deleting, setDeleting] = useState<string | null>(null);
  const [name, setName] = useState("");
  const [naming, setNaming] = useState(false);
  const listPlaying = (id: string) => now?.playlistId === id && now.playing;
  const create = () => {
    if (!name.trim()) return;
    store.create(name);
    setName("");
    setNaming(false);
  };

  if (!signedIn) {
    return (
      <Box className="flex-col gap-3 rounded-3xl border border-border bg-card p-5">
        <Text className="text-base text-foreground">{t("playlists.sign_in")}</Text>
        <Button label={t("auth.sign_in")} onPress={onSignIn} />
      </Box>
    );
  }
  if (store.lists == null) {
    return <Text className="text-sm text-muted-foreground">{t(store.sync === "load-failed" ? "playlists.load_failed" : "playlists.loading")}</Text>;
  }

  return (
    <Box className="flex-col gap-3">
      <PlaylistNotice store={store} />
      <Box className="rounded-3xl border border-border bg-card p-3">
        <Pressable onPress={() => setNaming((v) => !v)} label={t("playlists.new")} className="flex flex-row items-center gap-3 p-1" nativeClassName="flex-row items-center">
          <Box className="flex size-11 items-center justify-center rounded-xl border border-border bg-background" nativeClassName="items-center justify-center">
            <Icon node={iconPlus} size={20} tone="foreground" />
          </Box>
          <Text className="min-w-0 flex-1 text-base font-semibold text-foreground">{t("playlists.new")}</Text>
        </Pressable>
        {naming ? (
          <Box className="mt-2 flex flex-row items-center gap-2" nativeClassName="flex-row items-center">
            <Box className="min-w-0 flex-1">
              <Input value={name} onChange={setName} onSubmit={create} autoFocus placeholder={t("playlists.name")} label={t("playlists.name")} className={nameField} />
            </Box>
            <Button label={t("playlists.create")} onPress={create} disabled={!name.trim()} />
          </Box>
        ) : null}
      </Box>
      {store.lists.length === 0 ? <Text className="text-sm text-muted-foreground">{t("playlists.empty")}</Text> : null}
      {store.lists.map((p) => {
        const expanded = openId === p.id;
        return (
          <Box key={p.id} className="rounded-3xl border border-border bg-card p-3">
            <Pressable onPress={() => setOpenId(expanded ? null : p.id)} label={p.name} className="flex flex-row items-center gap-3 p-1" nativeClassName="flex-row items-center">
              <Box className="flex size-11 items-center justify-center rounded-xl bg-ill-brand-blue-pressed" nativeClassName="items-center justify-center">
                <Icon node={iconHeadphones} size={20} tone="onBrand" />
              </Box>
              <Box className="min-w-0 flex-1">
                <Text className="text-base font-semibold text-foreground" numberOfLines={1}>
                  {p.name}
                </Text>
                <Text className="text-xs text-muted-foreground">{t("playlists.count", { count: digits(p.items.length) })}</Text>
              </Box>
              <Icon node={expanded ? iconChevronUp : iconChevronDown} size={18} tone="muted" />
            </Pressable>
            {onPlayAll && p.items.length > 0 ? (
              <Box className="mt-2 flex flex-row items-center gap-2" nativeClassName="flex-row items-center">
                <Button
                  label={listPlaying(p.id) ? t("playlists.pause") : t("playlists.play")}
                  size="sm"
                  onPress={() => (now?.playlistId === p.id && onToggle ? onToggle() : onPlayAll(p.id))}
                />
                {onRepeat ? <SmallButton icon={repeat === "single" ? iconRepeatOne : iconRepeat} label={t(repeat === "all" ? "playlists.repeat_all" : repeat === "single" ? "playlists.repeat_one" : "playlists.repeat_off")} active={repeat !== "none"} onPress={onRepeat} /> : null}
              </Box>
            ) : null}
            {expanded ? (
              <Box className="mt-2 flex-col gap-1">
                {p.items.length === 0 ? <Text className="px-1 text-sm text-muted-foreground">{t("playlists.empty_list")}</Text> : null}
                {p.items.map((item, i) => {
                  const current = now?.playlistId === p.id && now.index === i;
                  return (
                  <Box key={`${item.slug}:${item.chapter ?? ""}:${item.verse ?? ""}`} className={cn("flex flex-row items-center gap-1 rounded-xl px-2 py-1", current ? "bg-secondary/15" : "bg-muted/40")} nativeClassName="flex-row items-center">
                    <Pressable onPress={() => (current && onToggle ? onToggle() : onPlay(item, i, p.id))} label={item.title} className="flex min-w-0 flex-1 flex-row items-center gap-2 py-2" nativeClassName="flex-row items-center">
                      <Icon node={current && now.playing ? iconPause : iconPlay} size={14} tone="secondary" filled />
                      <Text className="min-w-0 flex-1 text-sm text-foreground" numberOfLines={2}>
                        {item.title}
                      </Text>
                    </Pressable>
                    <SmallButton icon={iconChevronUp} label={t("playlists.move_up")} disabled={i === 0} onPress={() => store.moveItem(p.id, i, -1)} />
                    <SmallButton icon={iconChevronDown} label={t("playlists.move_down")} disabled={i === p.items.length - 1} onPress={() => store.moveItem(p.id, i, 1)} />
                    <SmallButton icon={iconTrash} label={t("playlists.remove_item")} onPress={() => store.removeItem(p.id, i)} />
                  </Box>
                  );
                })}
                {renaming?.id === p.id ? (
                  <Box className="mt-2 flex flex-row items-center gap-2" nativeClassName="flex-row items-center">
                    <Box className="min-w-0 flex-1">
                      <Input value={renaming.name} onChange={(v) => setRenaming({ id: p.id, name: v })} autoFocus label={t("playlists.name")} className={nameField} />
                    </Box>
                    <Button label={t("common.save")} onPress={() => (store.rename(p.id, renaming.name), setRenaming(null))} disabled={!renaming.name.trim()} />
                  </Box>
                ) : deleting === p.id ? (
                  <Box className="mt-2 flex-col gap-2">
                    <Text className="text-sm text-foreground">{t("playlists.delete_confirm")}</Text>
                    <Box className="flex flex-row gap-2" nativeClassName="flex-row">
                      <Button label={t("playlists.delete")} variant="destructive" onPress={() => (store.remove(p.id), setDeleting(null))} />
                      <Button label={t("common.cancel")} variant="outline" onPress={() => setDeleting(null)} />
                    </Box>
                  </Box>
                ) : (
                  <Box className="mt-2 flex flex-row gap-2" nativeClassName="flex-row">
                    <Button label={t("playlists.rename")} variant="outline" size="sm" onPress={() => setRenaming({ id: p.id, name: p.name })} />
                    <Button label={t("playlists.delete")} variant="ghost" size="sm" onPress={() => setDeleting(p.id)} />
                  </Box>
                )}
              </Box>
            ) : null}
          </Box>
        );
      })}
    </Box>
  );
}

function SmallButton({ icon, label, disabled, active, onPress }: { icon: typeof iconPlay; label: string; disabled?: boolean; active?: boolean; onPress: () => void }) {
  return (
    <Pressable onPress={onPress} disabled={disabled} label={label} className={cn("flex size-9 items-center justify-center rounded-lg", disabled && "opacity-30", active && "bg-secondary/15")} nativeClassName="items-center justify-center">
      <Icon node={icon} size={16} tone={active ? "secondary" : "muted"} />
    </Pressable>
  );
}
