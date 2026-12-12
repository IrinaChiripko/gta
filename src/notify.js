let audioCtx;

export function armAudio() {
  const Ctx = window.AudioContext || window.webkitAudioContext;
  if (!Ctx) return;
  if (!audioCtx) audioCtx = new Ctx();
  if (audioCtx.state === "suspended") audioCtx.resume();
}

export function playCue(kind) {
  const Ctx = window.AudioContext || window.webkitAudioContext;
  if (!Ctx) return;
  if (!audioCtx) audioCtx = new Ctx();
  if (audioCtx.state === "suspended") {
    audioCtx.resume().catch(() => {});
    return;
  }
  const now = audioCtx.currentTime;
  const notes = kind === "in" ? [392, 523.25, 659.25] : kind === "done" ? [523.25, 659.25, 783.99] : [523.25, 659.25];
  notes.forEach((freq, index) => {
    const osc = audioCtx.createOscillator();
    const gain = audioCtx.createGain();
    osc.type = "triangle";
    osc.frequency.value = freq;
    const start = now + index * 0.09;
    gain.gain.setValueAtTime(0.0001, start);
    gain.gain.exponentialRampToValueAtTime(0.07, start + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.0001, start + 0.2);
    osc.connect(gain);
    gain.connect(audioCtx.destination);
    osc.start(start);
    osc.stop(start + 0.22);
  });
}

export function notifyPermission() {
  if (typeof Notification === "undefined") return "unsupported";
  return Notification.permission;
}

export function askNotify() {
  if (typeof Notification === "undefined" || Notification.permission !== "default") {
    return Promise.resolve(notifyPermission());
  }
  return Notification.requestPermission().catch(() => "denied");
}

export function systemNotify(title, body, tag) {
  if (typeof Notification === "undefined" || Notification.permission !== "granted") return;
  try {
    const note = new Notification(title, { body, tag, silent: false });
    note.onclick = () => {
      window.focus();
      note.close();
    };
  } catch {
    /* insecure pages and some mobile browsers refuse this */
  }
}

export function buzz() {
  if (navigator.vibrate) navigator.vibrate([50, 40, 90]);
}
