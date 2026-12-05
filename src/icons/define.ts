declare const lucideBrand: unique symbol;

export type IconElement = readonly [tag: string, attrs: Readonly<Record<string, string>>];

/**
 * A Lucide icon. Only superpos creates these (from the Lucide set it ships),
 * so a surface can't mix icon sets.
 */
export interface LucideIcon {
  readonly name: string;
  readonly nodes: readonly IconElement[];
  readonly [lucideBrand]: true;
}

/** @internal */
export function lucide(name: string, nodes: readonly IconElement[]): LucideIcon {
  return { name, nodes } as unknown as LucideIcon;
}
