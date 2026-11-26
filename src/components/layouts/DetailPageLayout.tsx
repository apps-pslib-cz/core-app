"use client";

import { CSSProperties, ReactNode } from "react";
import {
  Box,
  Container,
  Group,
  Paper,
  Tabs,
  Title,
  useMantineTheme,
  type MantineSize,
  type MantineSpacing,
} from "@mantine/core";
import { useElementSize, useMediaQuery } from "@mantine/hooks";

export interface DetailCardItem {
  id: string;
  label: string;
  icon?: ReactNode;
  action?: ReactNode;
  content: ReactNode;
  /** Karta přes celou šířku mřížky (např. dlouhý seznam pod kartami s údaji). */
  wide?: boolean;
}

export interface DetailPageLayoutProps {
  /** Všechny karty/záložky */
  items: DetailCardItem[];
  /** Výchozí aktivní záložka (mobil) */
  defaultTab?: string;
  /** Změna aktivní záložky - jen na mobilu, desktop záložky nemá */
  onTabChange?: (tabId: string) => void;
  /** Titulek stránky */
  title?: ReactNode;
  /** Akce zobrazená vedle titulku */
  titleAction?: ReactNode;
  /** Obsah před titulkem (např. drobečková navigace) */
  header?: ReactNode;
  /** Obsah mezi titulkem a kartami (např. upozornění) */
  intro?: ReactNode;
  /** Obsah pod kartami */
  footer?: ReactNode;
  /** Odsazení kolem obsahu - klíč spacingu (`"md"`) nebo px */
  containerPy?: MantineSpacing | number;
  /** Maximální šířka obsahu (velikost Mantine `Container`), bez = celá šířka */
  containerSize?: MantineSize | number;
  /** Počet sloupců na desktopu - default 1 */
  cols?: number;
  /** Mezera mezi kartami */
  gap?: MantineSpacing | number;
  /** Padding uvnitř karet */
  cardPadding?: MantineSpacing | number;
  /** Zda mají karty rámeček */
  cardWithBorder?: boolean;
  /** Stín karet */
  cardWithShadow?: string;
  /** Maximální šířka obsahu v kartách (např. "1024px", "100%") */
  cardMaxWidth?: string | number;
}

/** Minimální pohodlná šířka jedné karty pro výpočet počtu sloupců. */
const MIN_CARD_WIDTH_PX = 480;

/** Mezera v px pro výpočet sloupců - `theme.spacing` vrací CSS délku. */
function spacingToPx(value: string | number): number {
  if (typeof value === "number") return value;
  const parsed = parseFloat(value);
  if (Number.isNaN(parsed)) return 16;
  return value.trim().endsWith("rem") ? parsed * 16 : parsed;
}

/** Kolik sloupců o šířce aspoň MIN_CARD_WIDTH_PX se vejde do naměřené šířky. */
export function fittingColumns(cols: number, containerWidth: number, gapPx: number): number {
  if (cols <= 1) return 1;
  if (!containerWidth) return cols; // ještě neproměřeno (první render)
  const max = Math.floor((containerWidth + gapPx) / (MIN_CARD_WIDTH_PX + gapPx));
  return Math.max(1, Math.min(cols, max));
}

/**
 * Layout stránky detailu s více sekcemi: na desktopu karty v mřížce, na
 * mobilu záložky. Sdílený pro appky na šabloně (`SISTER-REPOS.md` S-38,
 * S-45) - appka ho nekopíruje, rozšíření patří sem.
 *
 * @example
 * <DetailPageLayout
 *   title="Detail"
 *   header={<AppBreadcrumbs />}
 *   cols={2}
 *   items={[
 *     { id: "basic", label: "Základní údaje", icon: <IconInfoCircle />, content: <Basic /> },
 *     { id: "history", label: "Historie", content: <History />, wide: true },
 *   ]}
 * />
 */
export function DetailPageLayout({
  items,
  defaultTab,
  onTabChange,
  title,
  titleAction,
  header,
  intro,
  footer,
  containerPy = "md",
  containerSize,
  cols = 1,
  gap = "md",
  cardPadding = "xl",
  cardWithBorder = true,
  cardWithShadow = "md",
  cardMaxWidth,
}: DetailPageLayoutProps) {
  const theme = useMantineTheme();
  const isMobile = useMediaQuery(`(max-width: ${theme.breakpoints.md})`);
  const { ref: cardsRef, width: cardsContainerWidth } = useElementSize();

  const gapValue = typeof gap === "string" ? (theme.spacing[gap] ?? gap) : gap;
  // Počet sloupců se rozhoduje jednou pro celý řádek podle skutečně
  // naměřené šířky mřížky (ne okna) - grid tak nenechá osamělou kartu.
  const effectiveCols = isMobile
    ? 1
    : fittingColumns(cols, cardsContainerWidth, spacingToPx(gapValue));

  const titleRow = (title || titleAction) && (
    <Group justify="space-between" align="center" mb="md" wrap="wrap">
      {title ? <Title order={2}>{title}</Title> : <div />}
      {titleAction}
    </Group>
  );

  const card = (item: DetailCardItem, style?: CSSProperties) => (
    <Paper
      key={item.id}
      withBorder={cardWithBorder}
      shadow={cardWithShadow}
      p={cardPadding}
      radius="md"
      style={style}
      data-card-id={item.id}
    >
      <Group justify="space-between" align="center" mb="md" wrap="wrap">
        <Group gap={0}>
          {item.icon && <Box mr={8}>{item.icon}</Box>}
          <Title order={4}>{item.label}</Title>
        </Group>
        {item.action}
      </Group>
      {item.content}
    </Paper>
  );

  const body = isMobile ? (
    <>
      {header}
      {titleRow}
      {intro}
      <Tabs
        defaultValue={defaultTab || items[0]?.id || ""}
        onChange={(value) => {
          if (value) onTabChange?.(value);
        }}
      >
        <Tabs.List>
          {items.map((item) => (
            <Tabs.Tab key={item.id} value={item.id} leftSection={item.icon}>
              {item.label}
            </Tabs.Tab>
          ))}
        </Tabs.List>
        {items.map((item) => (
          <Tabs.Panel key={item.id} value={item.id} pt="md">
            {card(item)}
          </Tabs.Panel>
        ))}
      </Tabs>
      {footer}
    </>
  ) : (
    <>
      {header}
      {titleRow}
      {intro}
      <Box
        ref={cardsRef}
        style={{
          display: "grid",
          gridTemplateColumns: `repeat(${effectiveCols}, minmax(0, 1fr))`,
          gap: gapValue,
        }}
      >
        {items.map((item) =>
          card(item, {
            ...(cardMaxWidth ? { maxWidth: cardMaxWidth } : {}),
            ...(item.wide ? { gridColumn: "1 / -1" } : {}),
          }),
        )}
      </Box>
      {footer}
    </>
  );

  // `p` (ne ruční `${spacing}px`) - Mantine převede klíč spacingu i číslo
  // na platné CSS; skládání `calc(...)px` dřív odsazení tiše zahodilo.
  return (
    <Box p={containerPy} data-detail-layout>
      {containerSize ? (
        <Container size={containerSize} px={0}>
          {body}
        </Container>
      ) : (
        body
      )}
    </Box>
  );
}

export default DetailPageLayout;
