import { useMemo, useRef, useState, type ComponentType, type ReactNode } from "react";
import { cn } from "@vedic-patro/design-tokens/cn";
import { Box, Icon, Input, Pressable, Sheet, Text } from "@vedic-patro/ui";
import { KIND_SYMBOL, personName, type FamilySheet, type FamilyTreePage } from "@vedic-patro/features/banshabali";
import { CARD_H, CARD_W, coupleShift, DOOR_H, KNOT } from "@vedic-patro/drawing/family/family-layout";
import { personKind, type PersonKind } from "@vedic-patro/domain/family/family-tree";
import { useLocale } from "@vedic-patro/i18n/react";
import type { CanvasItem, FamilyCanvasProps, FamilyTab, FamilyTreeProps, RangeSliderProps } from "./contract";
import { FORM_SHEETS, SheetBody, sheetTitle } from "./FamilySheets";
import { FamilyPlatformContext } from "./platform";
import { FAMILY_ICONS } from "./icons";
import { SaveContext } from "./save";
import { ErrorText, FullMessage, KIND_CARD, Note, PersonCard, PlainButton, RoundButton } from "./parts";

const KINDS: PersonKind[] = ["male", "daughter", "married-in", "deceased"];

function Canvas({ page, View }: { page: FamilyTreePage; View: ComponentType<FamilyCanvasProps> }) {
  const { t, digits } = useLocale();
  const [key, setKey] = useState(false);
  const { layout, index } = page;
  if (!layout || !index) return null;
  const both = page.view === "both";
  // A person can be drawn twice (cousins who marry), so the place is part of the key.
  const seen = new Map<string, number>();
  const items: CanvasItem[] = layout.cards.map((c) => {
    const times = seen.get(c.id) ?? 0;
    seen.set(c.id, times + 1);
    return {
      key: times ? `${c.id}#${times}` : c.id,
      x: c.x,
      y: c.y,
      width: CARD_W,
      height: CARD_H,
      tone: personKind(index, c.id, c.asSpouse),
      faded: page.isFaded(c.id),
      short: personName(index.people.get(c.id), t).split(" ").find((w) => !/^(king|queen|prince|princess)$/i.test(w)),
      render: () => <PersonCard index={index} id={c.id} asSpouse={c.asSpouse} selected={page.selected === c.id} waiting={index.waiting.has(c.id)} faded={page.isFaded(c.id)} onPress={() => page.openSheet({ kind: "person", id: c.id })} />,
    };
  });
  for (const g of layout.ghosts) {
    items.push({
      key: `ghost-${g.anchor}-${g.relation}`,
      x: g.x,
      y: g.y,
      width: CARD_W,
      height: CARD_H,
      render: () => (
        <Pressable onPress={() => page.openSheet({ kind: "add", anchor: g.anchor, relation: g.relation })} label={t(`banshabali.action.${g.relation}`)} className="size-full flex-row items-center justify-center gap-2 rounded-xl border-2 border-dashed border-secondary bg-background">
          <Icon node={FAMILY_ICONS.plus} size={18} tone="secondary" />
          <Text className="text-sm font-semibold text-secondary">{t(`banshabali.add_${g.relation}`)}</Text>
        </Pressable>
      ),
    });
  }
  for (const d of layout.doors) {
    const p = index.people.get(d.id);
    const thar = p?.facts.thar;
    // Nothing to open and nothing known: the card's own sheet is enough.
    if (!d.known && !thar) continue;
    const label = both ? t("banshabali.older_short") : thar ? t("banshabali.birth_family", { thar }) : t("banshabali.birth_family_plain");
    items.push({
      key: `door-${d.id}-${d.x}`,
      x: d.x,
      y: d.y,
      width: CARD_W,
      height: DOOR_H,
      render: () => (
        <Pressable onPress={() => page.openBirthFamily(d.id)} label={`${label}: ${personName(p, t)}`} className={cn("size-full flex-row items-center justify-center gap-1 rounded-full border border-slot-spiritual/50 bg-slot-spiritual/10 px-2", !d.known && "border-dashed")}>
          <Text numberOfLines={1} className="text-sm font-semibold text-slot-spiritual-foreground">
            {label}
          </Text>
          <Icon node={d.known ? FAMILY_ICONS.chevronUp : FAMILY_ICONS.plus} size={16} tone="muted" />
        </Pressable>
      ),
    });
  }
  layout.knots.forEach((k, i) => {
    items.push({
      key: `knot-${i}`,
      x: k.x - KNOT / 2,
      y: k.y - KNOT / 2,
      width: KNOT,
      height: KNOT,
      render: () => (
        <Box className="size-full flex-col items-center justify-center rounded-full border border-border bg-card">
          <Text className="text-caption text-foreground">{KIND_SYMBOL["married-in"]}</Text>
        </Box>
      ),
    });
  });
  const focusGeneration = page.focus ? page.generation(page.focus) : 0;
  const self = page.data?.my_person && layout.cards.some((c) => c.id === page.data?.my_person) ? page.data.my_person : page.focus;
  return (
    <View
      // Another drawing starts afresh: its own zoom, its own place.
      key={page.view}
      width={layout.width}
      height={layout.height}
      lines={layout.lines}
      items={items}
      rows={layout.rows.map((r) => ({
        key: String(r.generation),
        x: r.x,
        y: r.y + CARD_H / 2,
        title: both ? (r.generation === 0 ? t("banshabali.me_row") : t("banshabali.up_n", { n: digits(r.generation) })) : t("banshabali.generation_n", { n: digits(r.generation) }),
        label: digits(r.generation),
        current: both ? r.generation === 0 : r.generation === focusGeneration,
      }))}
      target={page.target ? { key: page.target.id, shift: coupleShift(layout, page.target.id), n: page.target.n } : null}
      home={self ? { key: self, shift: coupleShift(layout, self) } : null}
      labels={{
        zoomIn: t("banshabali.zoom_in"),
        zoomOut: t("banshabali.zoom_out"),
        fit: t("banshabali.zoom_fit"),
        locate: t("banshabali.locate"),
        map: t("banshabali.map"),
        drawing: t("banshabali.view.tree"),
      }}
      corner={
        <Box className="flex-row items-end justify-end gap-2">
          {key ? (
            <Box className="flex-col gap-1 rounded-2xl border border-border bg-card p-3">
              {KINDS.map((k) => (
                <Box key={k} className="flex-row items-center gap-2">
                  <Box className={cn("size-6 flex-col items-center justify-center rounded-full border", KIND_CARD[k])}>
                    <Text className="text-caption text-foreground">{KIND_SYMBOL[k]}</Text>
                  </Box>
                  <Text className="text-sm text-foreground">{t(`banshabali.kind.${k}`)}</Text>
                </Box>
              ))}
            </Box>
          ) : null}
          <RoundButton icon="palette" label={t("banshabali.colour_key")} selected={key} onPress={() => setKey(!key)} />
        </Box>
      }
    />
  );
}

function Origins({ page }: { page: FamilyTreePage }) {
  const { t, digits } = useLocale();
  const focus = page.focus ? page.index?.people.get(page.focus) : undefined;
  return (
    <Box className="flex-col gap-3">
      <Text className="text-sm text-muted-foreground">{t("banshabali.origins_note", { name: personName(focus, t) })}</Text>
      {page.lines.map((l) => {
        const own = l.path.length === 0;
        const thar = l.from.facts.thar || l.earliest.facts.thar || (own ? (page.data?.thar ?? "") : "");
        const stops = l.generations === 1;
        const multhalo = own && !page.index?.parents(l.earliest.id).father ? page.data?.multhalo : "";
        return (
          <Box key={l.from.id} className="flex-col gap-1 rounded-2xl border border-border bg-card p-4">
            <Text className="text-lg font-semibold text-foreground">{thar ? t("banshabali.origins_line", { thar }) : t("banshabali.origins_unnamed")}</Text>
            <Text className="text-sm text-muted-foreground">{own ? t("banshabali.origins_own") : `${l.path.map((s) => t(`banshabali.field.${s}`)).join(" → ")}: ${personName(l.from, t)}`}</Text>
            <Text className="text-base text-foreground">{stops ? t("banshabali.origins_stop") : t("banshabali.origins_earliest", { name: personName(l.earliest, t), n: digits(l.generations) })}</Text>
            {multhalo ? <Text className="text-sm text-foreground">{`${t("banshabali.multhalo")}: ${multhalo}`}</Text> : null}
            {l.earliest.facts.birthplace ? <Text className="text-sm text-foreground">{`${t("banshabali.field.birthplace")}: ${l.earliest.facts.birthplace}`}</Text> : null}
            <Box className="flex-row pt-1">
              {stops ? (
                page.canEdit ? <PlainButton label={t("banshabali.origins_add")} onPress={() => page.openSheet({ kind: "person", id: l.from.id })} /> : null
              ) : (
                <PlainButton label={t("banshabali.origins_see")} onPress={() => page.show(l.earliest.id)} />
              )}
            </Box>
          </Box>
        );
      })}
    </Box>
  );
}

type FamilyTreeViewProps = FamilyTreeProps & { Tabs: ComponentType<{ tabs: FamilyTab[] }>; Canvas: ComponentType<FamilyCanvasProps>; Scroll: ComponentType<{ children: ReactNode }>; RangeSlider: ComponentType<RangeSliderProps> };

/** A family tree page, drawn the same on the website and in the app; each gives its canvas, scroll and tabs. */
export function FamilyTreeView(props: FamilyTreeViewProps) {
  const { platform, RangeSlider } = props;
  const value = useMemo(() => ({ ...platform, RangeSlider }), [platform, RangeSlider]);
  return (
    <FamilyPlatformContext.Provider value={value}>
      <Body {...props} />
    </FamilyPlatformContext.Provider>
  );
}

function Body({
  page,
  onShare,
  onSignIn,
  siteUrl,
  Tabs,
  Canvas: View,
  Scroll,
}: FamilyTreeViewProps) {
  const { t, digits } = useLocale();
  // The sheet slides out with what it was showing.
  const last = useRef<FamilySheet | null>(null);
  if (page.sheet) last.current = page.sheet;
  const sheet = page.sheet ?? last.current;
  const form = sheet !== null && FORM_SHEETS.has(sheet.kind);
  const save = useRef<(() => void) | null>(null);

  if (page.status !== "ready") {
    const message =
      page.status === "signed-out" ? (
        <FullMessage title={t("banshabali.sign_in_title")} body={t("banshabali.sign_in_body")} action={t("banshabali.log_in")} onAction={onSignIn} />
      ) : page.status === "loading" ? (
        <FullMessage title={t("banshabali.loading")} />
      ) : (
        <FullMessage title={page.loadError ?? t("banshabali.errors.other")} action={t("banshabali.retry")} onAction={page.retry} />
      );
    return <Scroll>{message}</Scroll>;
  }

  const empty = page.index!.people.size === 0;
  const tabs: FamilyTab[] = (["tree", "both", "origins"] as const).map((id) => ({ key: id, icon: id, label: t(`banshabali.view.${id}`), active: page.view === id, onPress: () => page.setView(id) }));
  const pending = page.canReview ? page.waiting : 0;
  const { from, to } = page.shown;
  return (
    <Box className="min-h-0 flex-1 flex-col">
      {empty ? (
        <Scroll>
          <FullMessage
            title={page.canEdit ? t("banshabali.start_title") : t("banshabali.start_waiting")}
            body={page.canEdit ? t("banshabali.start_body") : null}
            action={page.canEdit ? t("banshabali.start_title") : undefined}
            onAction={() => page.openSheet({ kind: "add", anchor: null, relation: "root" })}
          />
          <Box className="flex-col pt-4">
            <PlainButton label={t("banshabali.more")} onPress={() => page.openSheet({ kind: "menu" })} />
          </Box>
        </Scroll>
      ) : (
        <>
          <Box className="flex-col gap-2 px-2.5 pb-2">
            <Tabs tabs={tabs} />
            <Box className="flex-row items-center gap-2">
              {page.view === "tree" ? (
                <Pressable onPress={() => page.openSheet({ kind: "generations" })} className="min-h-11 min-w-0 shrink flex-row items-center gap-2 rounded-full border border-border bg-card px-4">
                  <Icon node={FAMILY_ICONS.layers} size={18} tone="muted" />
                  <Text numberOfLines={1} className="text-sm font-semibold text-foreground">
                    {[`${t("banshabali.generation")} ${digits(from)} – ${digits(Math.min(to, page.lastGeneration))}`, page.people === "all" ? null : t(`banshabali.filter.${page.people}`)].filter(Boolean).join(" · ")}
                  </Text>
                  <Icon node={FAMILY_ICONS.chevronDown} size={16} tone="muted" />
                </Pressable>
              ) : null}
              <Box className="flex-1 flex-col" />
              <RoundButton icon="search" label={t("banshabali.search")} selected={page.search !== null} onPress={() => page.setSearch(page.search === null ? "" : null)} />
              {page.canEdit && page.isFamily ? <RoundButton icon="userPlus" label={t("banshabali.invite_title")} onPress={() => page.openSheet({ kind: "invite", person: null })} /> : null}
              <RoundButton icon="ellipsis" label={t("banshabali.more")} badge={pending ? digits(pending) : null} onPress={() => page.openSheet({ kind: "menu" })} />
            </Box>
            {page.search !== null ? (
              <Box className="flex-row items-center gap-2">
                <Input
                  autoFocus
                  type="search"
                  label={t("banshabali.search")}
                  placeholder={t("banshabali.search")}
                  value={page.search}
                  onChange={page.setSearch}
                  onSubmit={() => page.step(1)}
                  className="min-h-11 min-w-0 flex-1 rounded-full border border-border bg-card px-4 text-base text-foreground"
                />
                {page.search ? <Text className="text-sm text-muted-foreground">{page.found.length ? t("banshabali.search_found", { n: digits(page.found.length) }) : t("banshabali.search_none")}</Text> : null}
                <RoundButton icon="chevronUp" label={t("banshabali.previous")} onPress={() => page.step(-1)} />
                <RoundButton icon="chevronDown" label={t("banshabali.next")} onPress={() => page.step(1)} />
              </Box>
            ) : null}
          </Box>
          {page.isGuest ? (
            <Box className="px-2.5 pb-2">
              <Note>{t("banshabali.guest_note")}</Note>
            </Box>
          ) : null}
          {page.view === "origins" ? (
            <Scroll>
              <Origins page={page} />
            </Scroll>
          ) : (
            <Canvas page={page} View={View} />
          )}
        </>
      )}

      {page.toast && !page.sheet ? (
        <Box className="absolute inset-x-3 bottom-20 max-w-lg flex-row self-center items-center gap-3 rounded-xl bg-foreground px-4 py-2">
          <Text className="min-w-0 flex-1 text-sm text-background">{page.toast.text}</Text>
          {page.toast.undo ? (
            <Pressable onPress={() => void page.undo()} className="min-h-11 flex-col justify-center px-2">
              <Text className="text-sm font-bold text-background">{t("banshabali.undo")}</Text>
            </Pressable>
          ) : null}
          <Pressable onPress={page.closeToast} label={t("banshabali.close")} className="min-h-11 flex-col justify-center px-1">
            <Text className="text-sm text-background">×</Text>
          </Pressable>
        </Box>
      ) : null}
      {page.error && !page.sheet ? (
        <Box className="px-3 pb-2">
          <ErrorText>{page.error}</ErrorText>
        </Box>
      ) : null}

      <SaveContext.Provider value={save}>
        <Sheet
          open={page.sheet !== null}
          onClose={page.closeSheet}
          title={sheet ? sheetTitle(page, sheet, t) : undefined}
          closeLabel={t("banshabali.close")}
          fullHeight={form}
          onSave={form ? () => save.current?.() : undefined}
          saveLabel={t(page.isOwner ? "banshabali.save" : "banshabali.send_short")}
          saveDisabled={page.saving}
          saveError={form ? page.error : null}
        >
          {sheet ? <SheetBody page={page} sheet={sheet} onShare={onShare} siteUrl={siteUrl} /> : null}
        </Sheet>
      </SaveContext.Provider>
    </Box>
  );
}
