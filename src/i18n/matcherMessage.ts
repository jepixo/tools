// utils/matcher.ts returns English sentences; translate them by shape at the edge.
import type { I18n, MessageKey } from '.';

const EXACT: Record<string, MessageKey> = {
  'What do you need? Type it, paste something, or drop a file.': 'match.prompt',
  'Looks like a JWT token. Decode it?': 'detect.jwt',
  'Valid JSON detected. Format or convert it?': 'detect.json',
  'Color value detected.': 'detect.color',
  'Unix timestamp detected.': 'detect.timestamp',
  'Base64 image data URL detected.': 'detect.dataUrl',
  'URL-encoded string detected.': 'detect.urlEncoded',
  'Looks like Base64 text.': 'detect.base64',
  'URL detected. Make a QR code or encode it?': 'detect.url',
  'CSV data detected.': 'detect.csv',
  'Text pasted. What would you like to do with it?': 'detect.text',
};

export function localizeMatcherMessage(message: string, t: I18n['t']): string {
  if (EXACT[message]) return t(EXACT[message]);
  let m = message.match(/^Best matches for “([\s\S]*)” with your (\d+) file\(s\):$/);
  if (m) return t('match.bestWithFiles', { query: m[1], count: Number(m[2]) });
  m = message.match(/^Best matches for “([\s\S]*)”:$/);
  if (m) return t('match.best', { query: m[1] });
  m = message.match(/^No exact match for “([\s\S]*)”\. Try other words or pick a popular tool:$/);
  if (m) return t('match.none', { query: m[1] });
  m = message.match(/^(\d+) files attached\. Pick a tool:$/);
  if (m) return t('match.filesAttached', { count: Number(m[1]) });
  m = message.match(/^([\s\S]*) attached\. Pick a tool:$/);
  if (m) return t('match.fileAttached', { name: m[1] });
  return message;
}
