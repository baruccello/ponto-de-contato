// Cor do artigo: texto branco ou preto conforme o contraste, e um tom legível sobre o branco para grifo, notas e citações.
export const hexOk = (v: string) => /^#[0-9a-f]{6}$/i.test(v || '');
export const hexToRgb = (hex: string): [number, number, number] => [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16)) as [number, number, number];
const lum = ([r, g, b]: number[]) => {
  const f = (c: number) => { c /= 255; return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4; };
  return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b);
};
export const ratio = (a: number[], b: number[]) => { const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p); return (x + 0.05) / (y + 0.05); };
export const inkFor = (rgb: number[]) => (ratio(rgb, [255, 255, 255]) >= ratio(rgb, [17, 17, 17]) ? '#ffffff' : '#111111');
export const readable = (rgb: number[]) => {
  let c = rgb.slice(), n = 0;
  while (ratio(c, [255, 255, 255]) < 4.5 && n++ < 24) c = c.map(v => v * 0.93);
  return '#' + c.map(v => Math.round(v).toString(16).padStart(2, '0')).join('');
};
