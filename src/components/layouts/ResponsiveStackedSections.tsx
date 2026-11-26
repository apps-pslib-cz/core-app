"use client";

import { ReactNode } from "react";
import { Stack, Tabs, useMantineTheme } from "@mantine/core";
import { useMediaQuery } from "@mantine/hooks";

export interface StackedSectionItem {
  id: string;
  label: string;
  icon?: ReactNode;
  content: ReactNode;
}

interface ResponsiveStackedSectionsProps {
  items: StackedSectionItem[];
  gap?: string | number;
  defaultTab?: string;
}

/**
 * Sekce zobrazené pod sebou na desktopu (beze změny oproti dřívějšímu
 * plochému `<Stack>`), na mobilu přepnuté do záložek - na rozdíl od
 * `DetailPageLayout` bez vlastního Paper/Title obalu kolem obsahu, protože
 * každá sekce si typicky svůj nadpis a Paper řeší sama.
 */
export function ResponsiveStackedSections({
  items,
  gap = "lg",
  defaultTab,
}: ResponsiveStackedSectionsProps) {
  const theme = useMantineTheme();
  const isMobile = useMediaQuery(`(max-width: ${theme.breakpoints.md})`);

  if (isMobile) {
    const defaultValue = defaultTab || items[0]?.id || "";
    return (
      <Tabs defaultValue={defaultValue}>
        <Tabs.List>
          {items.map((item) => (
            <Tabs.Tab key={item.id} value={item.id} leftSection={item.icon}>
              {item.label}
            </Tabs.Tab>
          ))}
        </Tabs.List>

        {items.map((item) => (
          <Tabs.Panel key={item.id} value={item.id} pt="md">
            {item.content}
          </Tabs.Panel>
        ))}
      </Tabs>
    );
  }

  return (
    <Stack gap={gap}>
      {items.map((item) => (
        <div key={item.id}>{item.content}</div>
      ))}
    </Stack>
  );
}
