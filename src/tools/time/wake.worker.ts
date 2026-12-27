// Says when so many milliseconds have gone by. Timers in here keep their pace when the tab is hidden.
let id = 0;
onmessage = (e: MessageEvent<number>) => { clearTimeout(id); if (e.data >= 0) id = setTimeout(() => postMessage(0), e.data) as unknown as number; };
