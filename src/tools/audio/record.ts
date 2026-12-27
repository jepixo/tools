/** A microphone that is being recorded. */
export interface Take { rec: MediaRecorder; stream: MediaStream; /** What was heard, once it has stopped. The microphone is let go of by then. */ parts: Promise<Blob[]> }
/** Asks for the microphone and gets it ready to record. Throws where there is none, where it is refused, and on a page without https. */
export async function listen(sound: MediaTrackConstraints | true = true): Promise<Take> {
  const stream = await navigator.mediaDevices.getUserMedia({ audio: sound }), free = () => stream.getTracks().forEach((x) => x.stop());
  try {
    const rec = new MediaRecorder(stream), parts: Blob[] = []; rec.ondataavailable = (e) => { if (e.data.size) parts.push(e.data); };
    return { rec, stream, parts: new Promise((ok) => { rec.onstop = () => { free(); ok(parts); }; }) };
  } catch (e) { free(); throw e; }
}
