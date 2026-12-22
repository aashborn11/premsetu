// No imports: used by the page's chart and by the picture drawn on the phone.

/**
 * Where a house's sign number and planets go, in the 300 × 300 box. The four side triangles (houses 3, 5, 9, 11)
 * are tall and narrow, so their planets go one under another; elsewhere two to a row. Shared with the phone-drawn picture.
 */
export function housePlaces(h: number, n: number, x: number, y: number): { label: [number, number]; items: [number, number][] } {
  if (h === 2 || h === 4 || h === 8 || h === 10) {
    const top = y - (n * 14) / 2 + 8;
    return { label: [x, top - 8], items: Array.from({ length: n }, (_, i) => [x, top + 8 + i * 14] as [number, number]) };
  }
  const rows = Math.ceil(n / 2);
  const top = y - (rows > 1 ? 8 : 2);
  return {
    label: [x, top - 10],
    items: Array.from({ length: n }, (_, i) => {
      const inRow = i === n - 1 && n % 2 === 1 ? 1 : 2;
      return [x + (inRow === 2 ? ((i % 2) - 0.5) * 24 : 0), top + 6 + Math.floor(i / 2) * 15] as [number, number];
    }),
  };
}

