/**
 * How much the landing page's lights may cost on this device: 0 everything, 1 without the fine layers on lit icons and at most
 * 60 frames a second, 2 at most 30. It starts from what the browser says about the device and steps down when frames come late.
 */
export type Pace = 0 | 1 | 2;
const KEY = 'pace', WINDOW = 90, LATE = 24;

function guess(): Pace {
  try { const kept = Number(sessionStorage.getItem(KEY)); if (kept === 1 || kept === 2) return kept; } catch { /* storage is off */ }
  const { deviceMemory: gb = 8, hardwareConcurrency: cores = 8, connection } = navigator as Navigator & { deviceMemory?: number; connection?: { saveData?: boolean } };
  return gb <= 2 || cores <= 2 ? 2 : gb <= 4 || cores <= 4 || connection?.saveData ? 1 : 0;
}

export function createPace(onChange: (p: Pace) => void) {
  let pace = guess(), frames = 0, late = 0, drawn = 0; onChange(pace);
  return {
    /** Call on every animation frame with the time since the one before. Returns false when this frame should be skipped. */
    due(now: number, gap: number, settled: boolean): boolean {
      // Long gaps are a hidden tab or a page that was busy with something else, not slow drawing.
      if (settled && pace < 2 && gap < 250) {
        frames++; if (gap > LATE) late++;
        if (frames >= WINDOW) {
          if (late > WINDOW * 0.4) { pace = (pace + 1) as Pace; try { sessionStorage.setItem(KEY, String(pace)); } catch { /* storage is off */ } onChange(pace); }
          frames = late = 0;
        }
      }
      if (now - drawn < [0, 14, 30][pace]) return false;
      drawn = now; return true;
    },
  };
}
