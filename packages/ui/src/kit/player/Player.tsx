import { useState, type ReactNode } from "react";
import { cn } from "@vedic-patro/design-tokens/cn";
import { documentsClasses } from "@vedic-patro/design-tokens/classes/documents-classes";
import { usePlaybackBar, useFullPlayer, usePlaylists, type PlaylistItem } from "@vedic-patro/features/documents";
import { Box, Button, Icon, Input, Pressable, Sheet, Text } from "@vedic-patro/ui";
import { useLocale } from "@vedic-patro/i18n/react";
import type { Shloka } from "@vedic-patro/api-client";
import type { PlaybackBarProps, PlaybackSeekArgs } from "../jyotish/contract";
import { iconBookOpen, iconCheck, iconChevronDown, iconChevronUp, iconHeadphones, iconPause, iconPlay, iconPlus, iconScrollText, iconSkipBack, iconSkipForward } from "../jyotish/icons";
import { iconListPlus, iconShare, iconTrash } from "./icons";

/**
 * The full player: the mini bar pulled up. The document's title, the seek slider and the
 * transport, an action row (Shloka · Share · Save · back to the text), and in place of the
 * picture the Shloka panel: the verse sounding now with its meaning, then the verses after it.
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
  open: boolean;
  onClose: () => void;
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
};

export function FullPlayer(props: FullPlayerProps) {
  const [shlokaView, setShlokaView] = useState(false);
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

  return (
    <Sheet open={props.open} onClose={props.onClose} title={player.title} closeLabel={copy.collapse} fullHeight maxHeightPercent={96}>
      <Box className="flex-col gap-5 pb-6">
        {shlokaView ? (
          <ShlokaPanel player={player} onPlay={props.onPlayShloka} />
        ) : (
          <Box className="mx-auto mt-2 flex size-52 items-center justify-center rounded-3xl bg-ill-brand-blue-pressed" nativeClassName="items-center justify-center">
            <Icon node={iconHeadphones} size={72} tone="onBrand" />
          </Box>
        )}

        <Box className="flex-col items-center gap-1" nativeClassName="items-center">
          <Text className="text-center text-xl font-semibold text-foreground" numberOfLines={2}>
            {heading}
          </Text>
          {player.subtitle && player.subtitle !== heading ? <Text className="text-center text-sm text-muted-foreground">{player.subtitle}</Text> : null}
        </Box>

        {times ? (
          <Box className="flex flex-row items-center gap-2" nativeClassName="flex-row items-center">
            <Text className="w-10 text-xs tabular-nums text-muted-foreground">{times.current}</Text>
            <Box className="min-w-0 flex-1">
              {full ? (
                props.renderSeek({ value: props.fullCurrentTime, max: props.fullDuration || 1, fillPct: bar.full.fillPct, label: bar.copy.seek, onChange: props.onSeekFull })
              ) : (
                <Box className="h-1 overflow-hidden rounded-full bg-muted">
                  <Box className="h-full bg-secondary" widthPercent={bar.verse.fillPct} />
                </Box>
              )}
            </Box>
            <Text className="w-10 text-right text-xs tabular-nums text-muted-foreground">{times.total}</Text>
          </Box>
        ) : null}

        <Box className="flex flex-row items-center justify-center gap-6" nativeClassName="flex-row items-center justify-center">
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
            className="flex size-16 items-center justify-center rounded-full bg-secondary"
            nativeClassName="items-center justify-center"
          >
            <Icon node={playing ? iconPause : iconPlay} size={28} tone="onSecondary" filled />
          </Pressable>
          <RoundButton
            icon={iconSkipForward}
            label={verse ? bar.copy.nextVerse : bar.copy.nextTrack}
            disabled={verse ? !props.hasNext : !full || !props.hasNextFull}
            onPress={verse ? props.onNext : props.onNextFull}
          />
        </Box>

        <Box className="flex flex-row justify-center gap-2" nativeClassName="flex-row justify-center">
          <Action icon={iconScrollText} label={copy.shloka} selected={shlokaView} onPress={() => setShlokaView((v) => !v)} />
          <Action icon={iconShare} label={copy.share} onPress={() => props.onShare(player.share)} />
          {player.item ? <Action icon={iconListPlus} label={copy.save} onPress={() => player.item && props.onSave(player.item)} /> : null}
          <Action icon={iconBookOpen} label={copy.openText} onPress={props.onOpenText} />
        </Box>
      </Box>
    </Sheet>
  );
}

/** The verse sounding now, its meaning, then the verses after it (each plays on a tap). */
function ShlokaPanel({ player, onPlay }: { player: ReturnType<typeof useFullPlayer>; onPlay: (id: number) => void }) {
  const { current, upcoming, copy } = player;
  return (
    <Box className="flex-col gap-3">
      {current ? (
        <Box className="flex-col gap-2 rounded-2xl bg-muted/50 p-4">
          <Text className="text-sm font-semibold text-secondary">{current.label}</Text>
          <Text className={documentsClasses.verseText}>{current.sanskrit}</Text>
          {current.meaning ? (
            <>
              <Text className="mt-1 text-xs font-semibold uppercase text-muted-foreground">{copy.meaning}</Text>
              <Text className="text-base leading-relaxed text-foreground">{current.meaning}</Text>
            </>
          ) : null}
        </Box>
      ) : (
        <Text className="text-sm text-muted-foreground">{copy.noVerse}</Text>
      )}
      {upcoming.length ? <Text className="mt-2 text-sm font-semibold text-foreground">{copy.upNext}</Text> : null}
      {upcoming.map((v) => (
        <Pressable key={v.id} onPress={() => onPlay(v.id)} disabled={!v.canPlay} label={v.label} className={cn("flex flex-row gap-3 rounded-xl px-2 py-2", !v.canPlay && "opacity-50")} nativeClassName="flex-row">
          <Text className="w-12 text-sm font-semibold text-secondary">{v.label}</Text>
          <Text className="min-w-0 flex-1 font-vedic text-base text-foreground" numberOfLines={2}>
            {v.sanskrit}
          </Text>
        </Pressable>
      ))}
    </Box>
  );
}

function RoundButton({ icon, label, disabled, onPress }: { icon: typeof iconPlay; label: string; disabled?: boolean; onPress?: () => void }) {
  const off = disabled || !onPress;
  return (
    <Pressable onPress={onPress} disabled={off} label={label} className={cn("flex size-12 items-center justify-center rounded-full", off && "opacity-30")} nativeClassName="items-center justify-center">
      <Icon node={icon} size={26} filled />
    </Pressable>
  );
}

function Action({ icon, label, selected, onPress }: { icon: typeof iconPlay; label: string; selected?: boolean; onPress: () => void }) {
  return (
    <Pressable
      onPress={onPress}
      label={label}
      selected={selected}
      className={cn("flex min-w-18 flex-col items-center gap-1 rounded-2xl px-3 py-2", selected ? "bg-secondary/15" : "bg-muted/60")}
      nativeClassName="items-center"
    >
      <Icon node={icon} size={20} tone={selected ? "secondary" : "foreground"} />
      <Text className={cn("text-xs font-medium", selected ? "text-secondary" : "text-foreground")}>{label}</Text>
    </Pressable>
  );
}

export type SavePlaylistSheetProps = {
  /** What to save; the sheet is closed while it is null. */
  item: PlaylistItem | null;
  onClose: () => void;
  signedIn: boolean;
  onSignIn: () => void;
};

/** "Save to playlist": the reader's playlists with ticks, and a new one. Guests are asked to sign in. */
export function SavePlaylistSheet({ item, onClose, signedIn, onSignIn }: SavePlaylistSheetProps) {
  const { t, digits } = useLocale();
  const store = usePlaylists();
  const [name, setName] = useState("");
  const create = () => {
    if (!item || !name.trim()) return;
    store.create(name, item);
    setName("");
  };
  return (
    <Sheet open={item != null} onClose={onClose} title={t("playlists.save_to")} closeLabel={t("common.done")}>
      {!signedIn ? (
        <Box className="flex-col gap-3 pb-4">
          <Text className="text-base text-foreground">{t("playlists.sign_in")}</Text>
          <Button label={t("auth.sign_in")} onPress={onSignIn} />
        </Box>
      ) : store.lists == null ? (
        <Text className="pb-4 text-sm text-muted-foreground">{t("playlists.loading")}</Text>
      ) : (
        <Box className="flex-col gap-1 pb-4">
          {item
            ? store.lists.map((p) => {
                const on = store.has(p.id, item);
                return (
                  <Pressable key={p.id} onPress={() => store.toggle(p.id, item)} role="checkbox" selected={on} label={p.name} className="flex flex-row items-center gap-3 rounded-xl px-2 py-3" nativeClassName="flex-row items-center">
                    <Box className={cn("flex size-6 items-center justify-center rounded-md border", on ? "border-secondary bg-secondary" : "border-border")} nativeClassName="items-center justify-center">
                      {on ? <Icon node={iconCheck} size={16} tone="onSecondary" /> : null}
                    </Box>
                    <Text className="min-w-0 flex-1 text-base text-foreground" numberOfLines={1}>
                      {p.name}
                    </Text>
                    <Text className="text-xs text-muted-foreground">{t("playlists.count", { count: digits(p.items.length) })}</Text>
                  </Pressable>
                );
              })
            : null}
          <Box className="mt-2 flex flex-row items-center gap-2" nativeClassName="flex-row items-center">
            <Box className="min-w-0 flex-1">
              <Input value={name} onChange={setName} onSubmit={create} placeholder={t("playlists.name")} label={t("playlists.name")} />
            </Box>
            <Button label={t("playlists.create")} icon={<Icon node={iconPlus} size={16} tone="onPrimary" />} onPress={create} disabled={!name.trim()} />
          </Box>
        </Box>
      )}
    </Sheet>
  );
}

export type PlaylistsViewProps = {
  signedIn: boolean;
  onSignIn: () => void;
  /** A row was pressed: open its page and play it (see `playPlaylistItem`). */
  onPlay: (item: PlaylistItem) => void;
};

/** The Playlists page: every playlist, open one to play, reorder or remove its items, rename or delete it. */
export function PlaylistsView({ signedIn, onSignIn, onPlay }: PlaylistsViewProps) {
  const { t, digits } = useLocale();
  const store = usePlaylists();
  const [openId, setOpenId] = useState<string | null>(null);
  const [renaming, setRenaming] = useState<{ id: string; name: string } | null>(null);
  const [deleting, setDeleting] = useState<string | null>(null);
  const [name, setName] = useState("");

  if (!signedIn) {
    return (
      <Box className="flex-col gap-3 rounded-3xl border border-border bg-card p-5">
        <Text className="text-base text-foreground">{t("playlists.sign_in")}</Text>
        <Button label={t("auth.sign_in")} onPress={onSignIn} />
      </Box>
    );
  }
  if (store.lists == null) return <Text className="text-sm text-muted-foreground">{t("playlists.loading")}</Text>;

  return (
    <Box className="flex-col gap-3">
      <Box className="flex flex-row items-center gap-2" nativeClassName="flex-row items-center">
        <Box className="min-w-0 flex-1">
          <Input value={name} onChange={setName} onSubmit={() => (store.create(name), setName(""))} placeholder={t("playlists.new")} label={t("playlists.new")} />
        </Box>
        <Button label={t("playlists.create")} onPress={() => (store.create(name), setName(""))} disabled={!name.trim()} />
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
            {expanded ? (
              <Box className="mt-2 flex-col gap-1">
                {p.items.length === 0 ? <Text className="px-1 text-sm text-muted-foreground">{t("playlists.empty_list")}</Text> : null}
                {p.items.map((item, i) => (
                  <Box key={`${item.slug}:${item.chapter ?? ""}:${item.verse ?? ""}`} className="flex flex-row items-center gap-1 rounded-xl bg-muted/40 px-2 py-1" nativeClassName="flex-row items-center">
                    <Pressable onPress={() => onPlay(item)} label={item.title} className="flex min-w-0 flex-1 flex-row items-center gap-2 py-2" nativeClassName="flex-row items-center">
                      <Icon node={iconPlay} size={14} tone="secondary" filled />
                      <Text className="min-w-0 flex-1 text-sm text-foreground" numberOfLines={2}>
                        {item.title}
                      </Text>
                    </Pressable>
                    <SmallButton icon={iconChevronUp} label={t("playlists.move_up")} disabled={i === 0} onPress={() => store.moveItem(p.id, i, -1)} />
                    <SmallButton icon={iconChevronDown} label={t("playlists.move_down")} disabled={i === p.items.length - 1} onPress={() => store.moveItem(p.id, i, 1)} />
                    <SmallButton icon={iconTrash} label={t("playlists.remove_item")} onPress={() => store.removeItem(p.id, i)} />
                  </Box>
                ))}
                {renaming?.id === p.id ? (
                  <Box className="mt-2 flex flex-row items-center gap-2" nativeClassName="flex-row items-center">
                    <Box className="min-w-0 flex-1">
                      <Input value={renaming.name} onChange={(v) => setRenaming({ id: p.id, name: v })} autoFocus label={t("playlists.name")} />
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

function SmallButton({ icon, label, disabled, onPress }: { icon: typeof iconPlay; label: string; disabled?: boolean; onPress: () => void }) {
  return (
    <Pressable onPress={onPress} disabled={disabled} label={label} className={cn("flex size-9 items-center justify-center rounded-lg", disabled && "opacity-30")} nativeClassName="items-center justify-center">
      <Icon node={icon} size={16} tone="muted" />
    </Pressable>
  );
}
