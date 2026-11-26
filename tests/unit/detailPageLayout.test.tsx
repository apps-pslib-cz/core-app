import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { MantineProvider } from "@mantine/core";
import type { ReactNode } from "react";
import {
  DetailPageLayout,
  fittingColumns,
  type DetailCardItem,
} from "@/components/layouts/DetailPageLayout";

const originalMatchMedia = window.matchMedia;

/** Přepne `useMediaQuery` na mobil (každý max-width dotaz platí). */
function asMobile() {
  window.matchMedia = vi.fn().mockImplementation((query: string) => ({
    matches: query.includes("max-width"),
    media: query,
    onchange: null,
    addListener: vi.fn(),
    removeListener: vi.fn(),
    addEventListener: vi.fn(),
    removeEventListener: vi.fn(),
    dispatchEvent: vi.fn(),
  }));
}

afterEach(() => {
  cleanup();
  window.matchMedia = originalMatchMedia;
});

const wrap = (ui: ReactNode) => render(<MantineProvider>{ui}</MantineProvider>);

const items: DetailCardItem[] = [
  { id: "basic", label: "Základní údaje", content: <p>obsah A</p> },
  { id: "history", label: "Historie", content: <p>obsah B</p>, wide: true },
];

describe("DetailPageLayout – desktop", () => {
  it("vykreslí všechny karty v mřížce, široká přes všechny sloupce", () => {
    const { container } = wrap(<DetailPageLayout items={items} cols={2} />);

    expect(screen.getByText("obsah A")).toBeInTheDocument();
    expect(screen.getByText("obsah B")).toBeInTheDocument();
    expect(screen.queryByRole("tablist")).toBeNull();

    const basic = container.querySelector<HTMLElement>('[data-card-id="basic"]');
    const history = container.querySelector<HTMLElement>('[data-card-id="history"]');
    expect(basic?.style.gridColumn).toBe("");
    expect(history?.style.gridColumn).toBe("1 / -1");
  });

  it("intro je mezi titulkem a kartami", () => {
    wrap(
      <DetailPageLayout
        items={items}
        title="Detail"
        intro={<div role="alert">Pozor</div>}
      />,
    );
    const title = screen.getByRole("heading", { level: 2, name: "Detail" });
    const intro = screen.getByRole("alert");
    const firstCard = screen.getByText("obsah A");

    expect(title.compareDocumentPosition(intro) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    expect(intro.compareDocumentPosition(firstCard) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
  });

  it("odsazení je platné CSS pro klíč spacingu i číslo (dřív se zahodilo)", () => {
    const { container, rerender } = wrap(<DetailPageLayout items={items} containerPy="md" />);
    const outer = () => container.querySelector("[data-detail-layout]") as HTMLElement;
    expect(outer().style.padding).toContain("--mantine-spacing-md");
    expect(outer().getAttribute("style")).not.toMatch(/\)px/);

    rerender(
      <MantineProvider>
        <DetailPageLayout items={items} containerPy={0} />
      </MantineProvider>,
    );
    expect(outer().getAttribute("style")).not.toMatch(/\)px/);
  });

  it("containerSize omezí šířku obsahu Mantine kontejnerem", () => {
    const { container } = wrap(<DetailPageLayout items={items} containerSize="sm" />);
    expect(container.querySelector(".mantine-Container-root")).not.toBeNull();
  });
});

describe("DetailPageLayout – mobil", () => {
  it("přepne karty do záložek, intro zůstává nad nimi", () => {
    asMobile();
    wrap(<DetailPageLayout items={items} intro={<div role="alert">Pozor</div>} />);

    expect(screen.getByRole("tablist")).toBeInTheDocument();
    expect(screen.getAllByRole("tab")).toHaveLength(2);
    expect(screen.getByRole("alert")).toBeInTheDocument();
  });

  it("volá onTabChange při přepnutí záložky (dřív se ignoroval)", () => {
    asMobile();
    const onTabChange = vi.fn();
    wrap(<DetailPageLayout items={items} onTabChange={onTabChange} />);

    fireEvent.click(screen.getByRole("tab", { name: "Historie" }));
    expect(onTabChange).toHaveBeenCalledWith("history");
  });
});

describe("fittingColumns", () => {
  it("vejde se tolik sloupců, kolik dovolí naměřená šířka", () => {
    expect(fittingColumns(2, 1100, 16)).toBe(2);
    expect(fittingColumns(2, 900, 16)).toBe(1);
    expect(fittingColumns(3, 0, 16)).toBe(3); // ještě neproměřeno
    expect(fittingColumns(1, 2000, 16)).toBe(1);
  });
});
