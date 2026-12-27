import { classifyFile } from '../utils/matcher';
import { HUE } from './ToolIcon';

// The four lamp colours, plus hues of the same strength between them. All of them carry the dark file name at 4.5:1 or better.
const MORE = { orange: '#FF8A3D', pink: '#FF7DB4', purple: '#B08CFF', indigo: '#7C9CFF', teal: '#2CCDB4', lime: '#A4D233', grey: '#BFBFBF' };
const { yellow, blue, red, green } = HUE, { orange, pink, purple, indigo, teal, lime, grey } = MORE;

const GROUPS: [string, string][] = [
  [red, 'pdf'],
  [blue, 'png apng ico icns'],
  [yellow, 'jpg jpeg jfif heic heif'],
  [orange, 'svg eps ai ppt pptx odp key'],
  [pink, 'gif mp4 mov mkv avi webm m4v'],
  [teal, 'webp avif qoi'],
  [indigo, 'bmp tif tiff psd tga pnm ppm pgm pbm doc docx odt rtf'],
  [purple, 'mp3 wav ogg flac aac m4a opus wma aif aiff mid midi'],
  [green, 'csv tsv xls xlsx ods'],
  [lime, 'json xml html htm css js jsx ts tsx yaml yml ini sql'],
  [grey, 'txt md log'],
];
const BY_EXT = new Map(GROUPS.flatMap(([hue, list]) => list.split(' ').map((ext) => [ext, hue] as const)));
const BY_KIND = { pdf: red, image: blue, audio: purple, video: pink, text: grey, other: grey };

/** A file card's colour, from its extension. Names without a known one go by the kind of file. */
export const fileHue = (name: string, file?: File) =>
  BY_EXT.get(/\.([^.]+)$/.exec(name)?.[1].toLowerCase() ?? '') ?? (file ? BY_KIND[classifyFile(file)] : grey);
