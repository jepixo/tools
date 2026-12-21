/* =========================================================
   BILLBLAZE EXACT COLOR PALETTES (ported from lib/colors.dart)
   ========================================================= */

export interface BillBlazePalette {
  primary: string;
  secondary: string;
  tertiary: string;
  quaternary?: string;
  white: string;
  black: string;
  transparent: string;
  extras: string[];
}

export const SMOKY_BLACK = '#5A6B0F';
export const DRAB_DARK_BROWN = '#262A10';
export const BROWN = '#54442B';
export const HONEY_DEW = '#E8F7EE';
export const PIGMENT_GREEN = '#53A548';
export const SEA_GREEN = '#4C934C';

export const OG_PALETTE: BillBlazePalette = {
  primary: '#4C934C', // seaGreen
  secondary: '#E8F7EE', // honeyDew
  tertiary: '#54442B', // brown
  white: '#FFFFFF',
  black: '#000000',
  transparent: 'transparent',
  extras: [],
};

export const ANOTHER_ONE_PALETTE: BillBlazePalette = {
  primary: '#322C2B',
  secondary: '#E4C59E',
  tertiary: '#AF8260',
  quaternary: '#803D3B',
  white: '#FFFFFF',
  black: '#000000',
  transparent: 'transparent',
  extras: [],
};

export const DARK_PALETTE: BillBlazePalette = {
  primary: '#242424',
  secondary: '#BBBBBB',
  tertiary: '#AF8260',
  quaternary: '#4C6B93',
  white: '#FFFFFF',
  black: '#000000',
  transparent: 'transparent',
  extras: [],
};

export const AGAIN_PALETTE: BillBlazePalette = {
  primary: '#FFFFFF',
  secondary: '#EAEAEA',
  tertiary: '#4CAF50', // Colors.green
  quaternary: '#1C110A',
  white: '#FFFFFF',
  black: '#000000',
  transparent: 'transparent',
  extras: [
    '#293132', // 0 - charcoal ink / border
    '#F9DC5C', // 1 - yellow
    '#E94F37', // 2 - coral red
    '#2196F3', // 3 - blue (Table tab)
    '#D62828', // 4 - crimson
    '#6279B8', // 5 - slate blue
    '#083D77', // 6 - deep navy
    '#931F1D', // 7 - dark red
    '#A594F9', // 8 - lavender (SizedItem tab)
    '#F44336', // 9 - red
    '#F6AE2D', // 10 - amber (List tab)
    '#401F3E', // 11 - plum
    '#9D75CB', // 12 - violet
  ],
};

export const DEFAULT_PALETTE: BillBlazePalette = AGAIN_PALETTE;
