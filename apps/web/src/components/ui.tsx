"use client";

import type { ReactNode } from "react";
import { Paragraph, Text, XStack, YStack } from "tamagui";

export function Muted({ children, size = "sm" }: { children: ReactNode; size?: "xs" | "sm" | "base" }) {
  return (
    <Paragraph fontSize={size} color="placeholder-color">
      {children}
    </Paragraph>
  );
}

/** Label/value pairs; each pair wraps to a stacked layout when there is no room beside the label. */
export function DefinitionList({ items }: { items: [string, ReactNode][] }) {
  return (
    <YStack gap="2">
      {items.map(([label, value]) => (
        <XStack key={label} gap="1" columnGap="4" flexWrap="wrap">
          <Text fontSize="sm" fontWeight="600" width={130}>
            {label}
          </Text>
          <Text fontSize="sm" flex={1} flexBasis={200}>
            {value}
          </Text>
        </XStack>
      ))}
    </YStack>
  );
}
