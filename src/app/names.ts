/** One name for several tools: "Image to JPG" and "Image to PNG" are "Image to JPG and PNG". */
export function joinNames(names: string[], lang: string): string {
  const words = names.map((n) => n.replace(/\s*\([^)]*\)$/, '').split(' ')), least = Math.min(...words.map((w) => w.length)); let same = 0;
  while (same < least - 1 && words.every((w) => w[same] === words[0][same])) same++;
  const ends = words.map((w) => w.slice(same).join(' ')), many = ends.length > 3;
  return [...words[0].slice(0, same), many ? `${ends.slice(0, 2).join(', ')} +${ends.length - 2}` : new Intl.ListFormat(lang).format(ends)].join(' ');
}
