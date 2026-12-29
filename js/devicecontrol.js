/* Device Control (group 20): educational lab on the EXISTING 3D console (console3d.js / usconsole-model.js).
   This file adds no machine and no panel. It is the "driver" of the existing hardware:
   it draws on the existing monitor, gives every existing button / knob / slider / trackball a real function,
   and adds the lesson demonstrations and the guided practice checklist (content: main.js, taken from the Word document). */

const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const W = 1024, H = 640;
const AX = 16, AY = 54, AW = 684, AH = 530;                 /* image area on the monitor */
const ACC = "#2fb8c4", GRN = "#3ddc97", AMB = "#e0a64a", MUT = "#93a4b5";
const SANS = "'Segoe UI', Tahoma, Arial, sans-serif";
const mono = (p) => "bold " + p + "px ui-monospace, Consolas, monospace";

const PROBES = {
  convex: { name: "Convex C5-2", use: "abdomen, obstetrics", freqs: [2, 3.5, 5], min: 6, max: 20, half: .56, r0: 4 },
  linear: { name: "Linear L12-4", use: "vessels, small parts", freqs: [5, 7.5, 10, 12], min: 2, max: 8, half: 0, width: 4.4 },
  phased: { name: "Phased P4-2", use: "heart (between the ribs)", freqs: [2, 2.5, 3.5], min: 8, max: 20, half: .75, r0: 0 }
};
/* exam presets: anatomy shown + suggested image settings. vessels: x (cm, + = right), z (depth cm), r, v = peak velocity cm/s */
const PRESETS = {
  abdomen: { name: "Abdomen", depth: 14, focus: 8, gain: 55, bg: .5,
    vessels: [{ n: "Aorta", x: .9, z: 9, r: .95, v: 90, pulse: .12 }, { n: "IVC", x: -1.3, z: 9.6, r: .8, v: -35, pulse: .05 }, { n: "Portal vein", x: -.2, z: 5.6, r: .5, v: 25, pulse: 0 }],
    cysts: [{ n: "Gallbladder", x: -2.6, z: 4.2, rx: 1.3, rz: .8 }, { n: "Cyst", x: 2.4, z: 6.4, rx: .7, rz: .7 }],
    lines: [{ n: "Diaphragm", z: 12.5, curve: .045, th: .22, b: 1.25 }, { z: 1.6, curve: 0, th: .12, b: .9 }] },
  cardiac: { name: "Cardiac", depth: 16, focus: 9, gain: 58, bg: .34,
    vessels: [{ n: "Left ventricle", x: .7, z: 8.6, r: 2.1, v: 100, pulse: .22 }, { n: "Right ventricle", x: -2.3, z: 6, r: 1.2, v: -60, pulse: .18 }, { n: "Left atrium", x: .9, z: 12.6, r: 1.6, v: 60, pulse: -.12 }],
    cysts: [], valve: { x: .8, z: 10.8 }, lines: [{ n: "Pericardium", z: 15, curve: .02, th: .2, b: 1.3 }] },
  vascular: { name: "Vascular (neck)", depth: 5, focus: 2, gain: 52, bg: .48,
    vessels: [{ n: "Carotid artery", x: .5, z: 2.4, r: .42, v: 85, pulse: .12 }, { n: "Jugular vein", x: -.7, z: 1.5, r: .55, v: -20, pulse: .06 }],
    cysts: [], lines: [{ n: "Muscle fascia", z: .8, curve: .02, th: .07, b: 1 }, { z: 3.8, curve: -.01, th: .09, b: .85 }] },
  small: { name: "Small parts (thyroid)", depth: 5, focus: 2, gain: 50, bg: .66,
    vessels: [{ n: "Carotid artery", x: 1.6, z: 2.3, r: .38, v: 80, pulse: .12 }],
    cysts: [{ n: "Trachea", x: -1.5, z: 2.4, rx: .7, rz: .75 }, { n: "Nodule", x: .2, z: 1.8, rx: .45, rz: .35 }],
    lines: [{ n: "Muscle layer", z: .7, curve: .015, th: .08, b: 1 }] }
};
const MODE_LABEL = { B: "B-MODE", M: "M-MODE", COLOR: "COLOR DOPPLER", PW: "PW DOPPLER", CW: "CW DOPPLER", DUPLEX: "DOPPLER (colour + spectrum)", "3D": "3D (simulated)", DUAL: "DUAL" };
const MODE_KEY = { "2D": "B", "M MODE": "M", COLOR: "COLOR", PW: "PW", CW: "CW", "D MODE": "DUPLEX", "3D": "3D", DUAL: "DUAL" };

/* what each existing control does in this lab: [group, explanation] */
export const INFO = {
  POWER: ["Main Control Panel", "Power Button: turns the ultrasound machine ON and OFF."],
  TRACKBALL: ["Main Control Panel", "Trackball: moves the cursor and selects on-screen options. Drag it; tap it to select what is under the cursor."],
  PATIENT: ["Basic Controls", "Patient: enter patient information and examination details."],
  PROBE: ["Basic Controls", "Probe Selection: select the appropriate transducer."],
  "BODY MARK": ["Basic Controls", "Exam Preset (on this console the BODY MARK key): choose the examination type; a body mark is added to the image."],
  FREEZE: ["Freeze and Cine", "Freeze: temporarily stops the live ultrasound image."],
  REVIEW: ["Freeze and Cine", "Cine (the REVIEW key): review previously acquired frames stored temporarily in the system. Turn a knob or roll the trackball to step through them."],
  SAVE: ["Measurement and Save", "Save: stores the current image and examination data."],
  STORE: ["Measurement and Save", "Store: stores the examination data (settings and measurements) without the picture."],
  PRINT: ["Measurement and Save", "Print: exports the current image as a PNG file."],
  REPORT: ["Measurement and Save", "Report: shows the examination report and saved images."],
  MEASURE: ["Measurement Controls", "Measurement: measure distances and dimensions. Move the cursor with the trackball, press SELECT for the first point, move, press SELECT again."],
  CALIPER: ["Measurement Controls", "Caliper: places a measurement point at the cursor."],
  SELECT: ["Measurement Controls", "Select: confirms: places a measurement point, or presses the on-screen item under the cursor."],
  CURSOR: ["Measurement Controls", "Cursor: shows / hides the cursor."],
  AUTO: ["Measurement Controls", "Auto: automatically measures the diameter of the largest structure in view."],
  CLEAR: ["Measurement Controls", "Clear: removes measurements and annotations."],
  COMMENT: ["Measurement Controls", "Comment: type a text annotation on the image."],
  EXIT: ["System Control", "Exit: closes the current menu or review."],
  GAIN: ["Gain Control", "Gain: adjusts overall image brightness by changing the amplification of the received echoes."],
  "GAIN KNOB": ["Gain Control", "Gain knob: drag right / up for a brighter image, left / down for a darker one."],
  DEPTH: ["Depth Control", "Depth: determines how deep the image displays internal structures."],
  "DEPTH / ZOOM": ["Depth Control", "Depth knob: drag to show deeper or more superficial structures."],
  FOCUS: ["TGC and Focus", "Focus: positions the focal zone, where the image is sharpest."],
  "FOCUS KNOB": ["TGC and Focus", "Focus knob: drag to move the focal zone (amber marker)."],
  TGC: ["TGC and Focus", "TGC: adjusts brightness at different depths to compensate for echo loss. Left slider = near field, right = far field."],
  FREQ: ["Image Control", "Frequency: higher = finer detail but less penetration."],
  "FREQUENCY KNOB": ["Image Control", "Frequency knob: higher = finer detail but less penetration."],
  ZOOM: ["Image Control", "Zoom: magnifies the image."],
  "2D": ["Imaging Modes", "B-Mode: two-dimensional grayscale image of anatomical structures."],
  "M MODE": ["Imaging Modes", "M-Mode: motion over time along the dashed line (move the line with the trackball)."],
  COLOR: ["Imaging Modes", "Color Doppler (simulated): flow direction and velocity in colour. Red = towards the probe, blue = away."],
  PW: ["Imaging Modes", "PW Doppler (simulated): blood-flow velocity at one selected location. Put the gate inside a vessel with the trackball."],
  CW: ["Imaging Modes", "CW Doppler (simulated): all velocities along the whole beam line."],
  "D MODE": ["Imaging Modes", "Doppler: colour flow and spectrum together (simulated)."],
  "3D": ["Imaging Modes", "3D (simulated): stacked slices giving a volume impression."],
  DUAL: ["Imaging Modes", "Dual: a reference picture on the left, the live image on the right."]
};

/* lesson demonstrations: which existing controls glow for each topic, and what the machine does */
export const DEMOS = {
  t1: { keys: ["TRACKBALL", "GAIN KNOB", "DEPTH / ZOOM", "PATIENT", "FREEZE"], view: "all", say: "These glowing parts are input interfaces: buttons, knobs and the trackball." },
  t2: { keys: ["POWER", "TRACKBALL", "GAIN KNOB", "FOCUS KNOB", "FREQUENCY KNOB", "DEPTH / ZOOM"], view: "panel", say: "Power button, trackball and control knobs. The monitor is a touch screen; type with your computer keyboard or the on-screen keys." },
  t3: { keys: ["PATIENT", "PROBE", "BODY MARK", "FREEZE", "SAVE"], view: "panel", say: "Patient, Probe, Exam Preset (BODY MARK key), Freeze and Save." },
  t4: { keys: ["DEPTH", "DEPTH / ZOOM"], view: "all", say: "Watch the depth scale: the image goes deeper, then shallower.", sweep: "depth" },
  t5: { keys: ["GAIN", "GAIN KNOB"], view: "all", say: "Watch the brightness: gain goes up, then down.", sweep: "gain" },
  t6: { keys: ["TGC 1", "TGC 2", "TGC 3", "TGC 4", "TGC 5", "TGC 6", "FOCUS", "FOCUS KNOB"], view: "all", say: "First the deep TGC sliders move, then the focal zone travels from near to far.", sweep: "tgcfocus" },
  t7: { keys: ["FREEZE", "REVIEW"], view: "all", say: "The image freezes, then Cine replays the stored frames. Press EXIT, then FREEZE to go live.", sweep: "cine" },
  t8: { keys: ["MEASURE", "TRACKBALL", "SELECT", "CALIPER", "SAVE"], view: "all", say: "A structure is measured automatically. Then try MEASURE, trackball, SELECT yourself, and press SAVE.", sweep: "measure" },
  t9: { keys: ["2D", "M MODE", "COLOR", "PW"], view: "all", say: "B-Mode, M-Mode, Color Doppler and PW Doppler are shown in turn.", sweep: "modes" },
  t10: { keys: ["POWER", "PATIENT", "PROBE", "DEPTH / ZOOM", "GAIN KNOB", "FREEZE", "MEASURE", "SAVE"], view: "all", say: "Guided practice started: follow the checklist under the machine.", sweep: "practice" }
};

const STORE_KEY = "vml-device-control";
const hash = (i, j) => { let h = (i * 374761393 + j * 668265263) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
function noise(x, z) {
  const i = Math.floor(x), j = Math.floor(z), fx = x - i, fz = z - j;
  const a = hash(i, j), b = hash(i + 1, j), c = hash(i, j + 1), d = hash(i + 1, j + 1);
  return a + (b - a) * fx + (c - a) * fz + (a - b - c + d) * fx * fz;
}

export function createDriver(hooks) {
  const S = {
    on: true, mode: "B", frozen: false, probe: "convex", preset: "abdomen",
    gain: 55, depth: 14, focus: 8, freq: 3.5, zoom: 1, tgc: [50, 50, 50, 50, 50, 50],
    cur: { x: 0, z: 9 }, cursor: false, measuring: false, pts: [], meas: [], comment: "",
    patient: { name: "", id: "", age: "" }, field: "name", menu: null,
    cine: [], cineAt: -1, cinePlay: false, t: 0, msg: "Ready", saved: [], dualT: null
  };
  try { S.saved = JSON.parse(localStorage.getItem(STORE_KEY)) || []; } catch (e) { S.saved = []; }

  const buf = document.createElement("canvas"), bg = buf.getContext("2d");
  const strip = document.createElement("canvas"); strip.width = AW; strip.height = 210; const sg = strip.getContext("2d");
  let geo = null, hits = [], last = 0, lastCine = 0, acc = 0, stripDirty = true, screenCanvas = null, drag = null;
  let practice = null, demoTimers = [];

  const probe = () => PROBES[S.probe], preset = () => PRESETS[S.preset];
  const D = () => S.depth / S.zoom;
  const stripH = () => (["M", "PW", "CW", "DUPLEX"].includes(S.mode) ? 210 : 0);
  const say = (m) => { S.msg = m; };
  const tNow = () => (S.cineAt >= 0 && S.cine[S.cineAt] !== undefined ? S.cine[S.cineAt] : S.t);
  const beat = (t) => Math.pow(Math.max(0, Math.sin(2 * Math.PI * 1.2 * t)), 2);      /* 72 per minute */

  /* ================= phantom ================= */
  const rad = (v, t) => v.r * (1 + v.pulse * (beat(t) - .35) * 1.6);
  function echo(x, z, t) {                                     /* reflectivity of the tissue at (x, z) cm */
    const P = preset(), breathe = S.preset === "abdomen" ? .25 * Math.sin(2 * Math.PI * t / 4) : 0;
    const zz = z - breathe;
    let e = P.bg * (.8 + .4 * noise(x * .9 + 40, zz * .9));
    if (z < .35) e = 1.05; else if (z < .9) e *= .72;
    for (const l of P.lines) { if (Math.abs(zz - (l.z + l.curve * x * x)) < l.th) e = l.b; }
    for (const c of P.cysts) {
      const q = Math.hypot((x - c.x) / c.rx, (zz - c.z) / c.rz);
      if (q < 1) e = c.n === "Nodule" ? .2 : .025; else if (q < 1.22) e = .85;
      else if (c.n !== "Nodule" && zz > c.z + c.rz && Math.abs(x - c.x) < c.rx * .8) e *= c.n === "Trachea" ? .3 : 1.35;   /* shadow / enhancement */
    }
    for (const v of P.vessels) {
      const r = rad(v, t), d = Math.hypot(x - v.x, zz - v.z);
      if (d < r) e = .03; else if (d < r + Math.max(.12, r * .14)) e = .9;
    }
    if (P.valve) {                                              /* mitral leaflet opening and closing */
      const open = 1 - beat(t), dx = x - P.valve.x;
      if (Math.abs(dx) < 1.5 && Math.abs(zz - (P.valve.z - open * (1.4 - Math.abs(dx)) * .9)) < .14) e = 1.15;
    }
    return e;
  }
  const tgcAt = (f) => { const p = clamp(f * 6 - .5, 0, 5), i = Math.floor(p), k = p - i; return S.tgc[i] * (1 - k) + S.tgc[Math.min(5, i + 1)] * k; };
  function level(x, z, depth, t) {                             /* displayed grey value 0..255 */
    const off = clamp(Math.abs(z - S.focus) / (D() * .35), 0, 1);      /* out of the focal zone = lateral blur */
    const lat = .03 + .34 * off;
    let e = echo(x, z, t);
    if (off > .08) e = (e * 2 + echo(x - lat, z, t) + echo(x + lat, z, t) + 2 * (echo(x - lat / 2, z, t) + echo(x + lat / 2, z, t))) / 8;
    const cell = .34 / S.freq + .03;                           /* higher frequency = finer speckle */
    const sp = .45 + 1.1 * noise(x / (cell * (1 + 4 * off)), z / cell);
    const att = Math.exp(-S.freq * depth * .02);
    const tgc = Math.pow(10, (tgcAt(depth / D()) - 50) / 70), gain = Math.pow(10, (S.gain - 55) / 48);
    return 255 * Math.pow(clamp(e * sp * att * tgc * gain * 1.15, 0, 1), .9);
  }

  /* ================= geometry ================= */
  function layout() {                                          /* screen px <-> tissue cm */
    const P = probe(), d = D(), h = AH - stripH() - 26, w = AW - 60;
    let wcm, hcm;
    if (S.probe === "linear") { wcm = P.width / S.zoom; hcm = d; }
    else { wcm = 2 * (P.r0 + d) * Math.sin(P.half); hcm = d; }
    const s = Math.min(w / wcm, h / hcm);
    return { s, cx: AX + AW / 2, top: AY + 14, h };
  }
  const toPx = (x, z) => { const g = layout(); return { x: g.cx + x * g.s, y: g.top + z * g.s }; };
  const toCm = (px, py) => { const g = layout(); return { x: (px - g.cx) / g.s, z: (py - g.top) / g.s }; };
  function depthOf(x, z) {                                     /* depth along the beam, or -1 outside the field of view */
    const P = probe(), d = D();
    if (S.probe === "linear") return Math.abs(x) <= P.width / 2 / S.zoom && z >= 0 && z <= d ? z : -1;
    const r = Math.hypot(x, z + P.r0), a = Math.atan2(x, z + P.r0);
    return Math.abs(a) <= P.half && r >= P.r0 && r <= P.r0 + d ? r - P.r0 : -1;
  }
  function beamPoint(depth) {                                  /* point at a depth on the beam through the cursor */
    const P = probe();
    if (S.probe === "linear") return { x: clamp(S.cur.x, -P.width / 2 / S.zoom, P.width / 2 / S.zoom), z: depth };
    const a = clamp(Math.atan2(S.cur.x, S.cur.z + P.r0), -P.half, P.half);
    return { x: (P.r0 + depth) * Math.sin(a), z: (P.r0 + depth) * Math.cos(a) - P.r0 };
  }
  const vesselAt = (x, z, t) => preset().vessels.find((v) => Math.hypot(x - v.x, z - v.z) < rad(v, t));
  function clampCursor() {
    S.cur.z = clamp(S.cur.z, .2, D() - .1);
    const half = S.probe === "linear" ? probe().width / 2 / S.zoom : (probe().r0 + S.cur.z) * Math.sin(probe().half);
    S.cur.x = clamp(S.cur.x, -half * .97, half * .97);
  }

  /* ================= image ================= */
  function renderB(t, key) {
    const g = layout(), W2 = AW >> 1, H2 = g.h >> 1;
    const sig = [S.probe, S.preset, D(), S.zoom, H2].join();
    if (!geo || geo.sig !== sig) {
      buf.width = W2; buf.height = H2 + 8;
      const list = [];
      for (let j = 0; j < buf.height; j++) for (let i = 0; i < W2; i++) {
        const c = toCm(AX + i * 2 + 1, AY + j * 2 + 1), dp = depthOf(c.x, c.z);
        if (dp >= 0) list.push((j * W2 + i) * 4, c.x, c.z, dp);
      }
      geo = { sig, list, img: bg.createImageData(W2, buf.height) };
      for (let o = 3; o < geo.img.data.length; o += 4) geo.img.data[o] = 255;
    }
    const d = geo.img.data, L = geo.list, color = key === "COLOR" || key === "DUPLEX";
    const roi = color ? { x: S.cur.x, z: S.cur.z, w: D() * .2, h: D() * .16 } : null;
    for (let k = 0; k < L.length; k += 4) {
      const o = L[k], x = L[k + 1], z = L[k + 2], val = level(x, z, L[k + 3], t);
      let r = val, gr = val, b = val;
      if (roi && val < 90 && Math.abs(x - roi.x) < roi.w && Math.abs(z - roi.z) < roi.h) {
        const v = vesselAt(x, z, t);
        if (v) {
          const q = 1 - Math.pow(Math.hypot(x - v.x, z - v.z) / rad(v, t), 2) * .6;          /* faster in the centre */
          const s = (Math.abs(v.v) > 45 ? .35 + .65 * beat(t) : .7) * q, up = v.v > 0;
          r = up ? 110 + 145 * s : 10; gr = up ? 150 * s * s : 160 * s * s; b = up ? 10 : 120 + 135 * s;
        }
      }
      d[o] = r; d[o + 1] = gr; d[o + 2] = b;
    }
    bg.putImageData(geo.img, 0, 0);
    return roi;
  }

  function stripColumns(n, dt) {                               /* M-mode / spectral Doppler trace, scrolling */
    const h = strip.height, w = strip.width, px = 2;
    for (let c = 0; c < n; c++) {
      const t = S.t - (n - 1 - c) * dt;
      sg.drawImage(strip, -px, 0);
      sg.fillStyle = "#000"; sg.fillRect(w - px, 0, px, h);
      if (S.mode === "M") {
        for (let y = 0; y < h; y += 2) {
          const dp = y / h * D(), p = beamPoint(dp), v = level(p.x, p.z, dp, t) | 0;
          sg.fillStyle = "rgb(" + v + "," + v + "," + v + ")"; sg.fillRect(w - px, y, px, 2);
        }
      } else {
        const base = h * .62, scale = h * .55 / 130;            /* 130 cm/s full scale */
        let list = [];
        if (S.mode === "CW") { for (let dp = 0; dp < D(); dp += .25) { const p = beamPoint(dp), v = vesselAt(p.x, p.z, t); if (v && !list.includes(v)) list.push(v); } }
        else { const v = vesselAt(S.cur.x, S.cur.z, t); if (v) list = [v]; }
        for (let y = 0; y < h; y += 3) { if (Math.random() < .06) { sg.fillStyle = "#333"; sg.fillRect(w - px, y, px, 2); } }
        list.forEach((v) => {
          const peak = v.v * (Math.abs(v.v) > 45 ? .28 + .72 * beat(t) : .9 + .1 * Math.sin(t * 2));
          const top = base - peak * scale, lo = S.mode === "CW" ? base : base - peak * scale * .55;
          for (let y = Math.min(top, lo); y < Math.max(top, lo); y += 2) {
            const b = clamp((70 + Math.random() * 150) * Math.pow(10, (S.gain - 55) / 70), 0, 255) | 0;
            sg.fillStyle = "rgb(" + b + "," + b + "," + b + ")"; sg.fillRect(w - px, y, px, 2);
          }
        });
      }
    }
    stripDirty = false;
  }
  function resetStrip() { sg.fillStyle = "#000"; sg.fillRect(0, 0, strip.width, strip.height); if (stripH()) stripColumns(Math.floor(AW / 2), 1 / 40); }

  /* ================= drawing the monitor ================= */
  function button(g, x, y, w, h, text, fn, on, size) {
    g.fillStyle = on ? "#14626d" : "#0f2430"; g.fillRect(x, y, w, h);
    g.strokeStyle = on ? ACC : "#28495a"; g.lineWidth = 1.5; g.strokeRect(x, y, w, h);
    g.fillStyle = "#e8eef4"; g.textAlign = "center"; g.textBaseline = "middle"; g.font = "bold " + (size || 17) + "px " + SANS;
    g.fillText(text, x + w / 2, y + h / 2 + 1, w - 8);
    g.textBaseline = "alphabetic";
    hits.push({ x, y, w, h, fn, drag: null });
  }
  function box(g, title) {
    const x = AX + 40, y = AY + 26, w = AW - 80, h = AH - 52;
    g.fillStyle = "rgba(7,19,26,.97)"; g.fillRect(x, y, w, h); g.strokeStyle = ACC; g.strokeRect(x, y, w, h);
    hits.push({ x: AX, y: AY, w: AW, h: AH, fn: () => {} });    /* menu blocks the image behind it */
    g.fillStyle = ACC; g.font = mono(20); g.textAlign = "left"; g.fillText(title, x + 18, y + 32);
    button(g, x + w - 92, y + 10, 78, 34, "EXIT", () => press("EXIT"));
    return { x: x + 18, y: y + 52, w: w - 36, h: h - 64 };
  }
  function keyboard(g, x, y, w, onKey) {
    const rows = ["1234567890", "QWERTYUIOP", "ASDFGHJKL", "ZXCVBNM-"], kw = w / 10;
    rows.forEach((r, j) => [...r].forEach((ch, i) => button(g, x + i * kw + j * kw * .25, y + j * 46, kw - 6, 40, ch, () => onKey(ch))));
    button(g, x, y + 4 * 46, kw * 4, 40, "SPACE", () => onKey(" "));
    button(g, x + kw * 4 + 8, y + 4 * 46, kw * 2.4, 40, "DELETE", () => onKey("Backspace"));
  }
  function typeKey(k) {
    const limit = { name: 26, id: 14, age: 3, comment: 40 };
    const tgt = S.menu === "patient" ? S.field : S.menu === "comment" ? "comment" : null;
    if (!tgt) return false;
    let v = tgt === "comment" ? S.comment : S.patient[tgt];
    if (k === "Backspace") v = v.slice(0, -1);
    else if (k === "Enter") { press("EXIT"); return true; }
    else if (k === "Tab") { S.field = { name: "id", id: "age", age: "name" }[S.field]; return true; }
    else if (k.length === 1 && v.length < limit[tgt]) v += k.toUpperCase();
    else return false;
    if (tgt === "comment") S.comment = v; else S.patient[tgt] = v;
    return true;
  }
  function drawMenu(g) {
    if (S.menu === "patient") {
      const b = box(g, "PATIENT INFORMATION");
      [["name", "Patient name"], ["id", "Patient ID"], ["age", "Age"]].forEach(([k, label], i) => {
        const y = b.y + i * 46;
        g.fillStyle = MUT; g.font = "17px " + SANS; g.textAlign = "left"; g.fillText(label, b.x, y + 25);
        button(g, b.x + 140, y, b.w - 140, 38, (S.patient[k] || "") + (S.field === k ? " _" : ""), () => { S.field = k; }, S.field === k);
      });
      keyboard(g, b.x, b.y + 146, b.w - 30, typeKey);
      button(g, b.x + b.w - 150, b.y + 146 + 4 * 46, 150, 40, "OK", () => press("EXIT"), true);
    } else if (S.menu === "comment") {
      const b = box(g, "COMMENT (text annotation)");
      button(g, b.x, b.y, b.w, 44, S.comment + " _", () => {}, true);
      keyboard(g, b.x, b.y + 70, b.w - 30, typeKey);
      button(g, b.x + b.w - 150, b.y + 70 + 4 * 46, 150, 40, "OK", () => press("EXIT"), true);
    } else if (S.menu === "probe") {
      const b = box(g, "SELECT TRANSDUCER");
      Object.entries(PROBES).forEach(([k, p], i) => button(g, b.x, b.y + i * 70, b.w, 58, p.name + "   (" + p.use + ")", () => setProbe(k), S.probe === k, 21));
    } else if (S.menu === "preset") {
      const b = box(g, "EXAM PRESET");
      Object.entries(PRESETS).forEach(([k, p], i) => button(g, b.x, b.y + i * 66, b.w, 54, p.name, () => setPreset(k), S.preset === k, 21));
    } else if (S.menu === "report") {
      const b = box(g, "EXAMINATION REPORT");
      const lines = ["Patient: " + (S.patient.name || "-") + "    ID: " + (S.patient.id || "-") + "    Age: " + (S.patient.age || "-"),
        "Exam: " + preset().name + "    Probe: " + probe().name,
        "Gain " + S.gain + " %   Depth " + S.depth + " cm   Focus " + S.focus + " cm   " + S.freq + " MHz",
        "Measurements: " + (S.meas.length ? S.meas.map((m, i) => "D" + (i + 1) + " " + m.cm.toFixed(2) + " cm").join(",  ") : "none"),
        "Comment: " + (S.comment || "-"), "Saved records: " + S.saved.length + " (newest first)"];
      g.fillStyle = "#e8eef4"; g.font = "18px " + SANS; g.textAlign = "left";
      lines.forEach((l, i) => g.fillText(l, b.x, b.y + 16 + i * 30, b.w));
      S.saved.slice(0, 3).forEach((r, i) => {
        const x = b.x + i * ((b.w) / 3), y = b.y + 200, w = b.w / 3 - 10;
        if (r.img) { if (!r._el) { r._el = new Image(); r._el.src = r.img; } if (r._el.complete) g.drawImage(r._el, x, y, w, w * AH / AW); }
        else { g.strokeStyle = "#28495a"; g.strokeRect(x, y, w, w * AH / AW); g.fillStyle = MUT; g.font = "15px " + SANS; g.fillText("data only", x + 14, y + 40); }
        g.fillStyle = MUT; g.font = "13px " + SANS; g.fillText(r.time + "  " + (r.patient.name || "no name"), x, y + w * AH / AW + 18, w);
      });
    }
  }

  function draw(g) {
    screenCanvas = g.canvas; hits = [];
    g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = 1; g.lineWidth = 1; g.direction = "ltr"; g.textBaseline = "alphabetic";
    g.fillStyle = "#02070a"; g.fillRect(0, 0, W, H);
    if (!S.on) {
      g.textAlign = "center"; g.fillStyle = "#1c2c36"; g.font = mono(54); g.fillText("STANDBY", W / 2, H / 2);
      g.fillStyle = "#45606e"; g.font = "26px " + SANS; g.fillText("Press the POWER button to turn on the machine", W / 2, H / 2 + 50);
      return;
    }
    /* status bar */
    g.fillStyle = "#0b1a22"; g.fillRect(0, 0, W, 46);
    g.textAlign = "left"; g.fillStyle = ACC; g.font = mono(20); g.fillText(MODE_LABEL[S.mode], 16, 30);
    g.fillStyle = MUT; g.font = mono(15);
    g.fillText(probe().name + "  " + S.freq + " MHz  |  " + preset().name + "  |  " + (S.patient.name || S.patient.id || "NO PATIENT"), 350, 29, 540);
    g.textAlign = "right"; g.fillStyle = S.frozen ? AMB : GRN; g.font = mono(20); g.fillText(S.cineAt >= 0 ? "CINE" : S.frozen ? "FROZEN" : "LIVE", W - 16, 30);

    /* image */
    g.fillStyle = "#000"; g.fillRect(AX, AY, AW, AH);
    const t = tNow(), geom = layout(), sh = stripH();
    g.save(); g.beginPath(); g.rect(AX, AY, AW, AH - sh); g.clip();
    if (S.mode === "DUAL") {
      renderB(S.dualT ?? t, "B"); g.drawImage(buf, 0, 0, buf.width, buf.height, AX, AY + 60, AW / 2, buf.height);
      renderB(t, "B"); g.drawImage(buf, 0, 0, buf.width, buf.height, AX + AW / 2, AY + 60, AW / 2, buf.height);
      g.fillStyle = MUT; g.font = mono(15); g.textAlign = "center"; g.fillText("REFERENCE", AX + AW / 4, AY + 40); g.fillText("LIVE", AX + AW * 3 / 4, AY + 40);
    } else if (S.mode === "3D") {
      renderB(t, "B");
      g.globalCompositeOperation = "lighter";
      for (let i = 6; i >= 0; i--) { g.globalAlpha = i ? .14 : .75; const k = 1 - i * .035; g.drawImage(buf, AX + i * 17 - 40 + AW * (1 - k) / 2, AY - i * 7 + 40, AW * k, buf.height * 2 * k); }
      g.globalCompositeOperation = "source-over"; g.globalAlpha = 1;
    } else {
      const roi = renderB(t, S.mode);
      g.imageSmoothingEnabled = true; g.drawImage(buf, AX, AY, buf.width * 2, buf.height * 2);
      if (roi) { const a = toPx(roi.x - roi.w, roi.z - roi.h), b = toPx(roi.x + roi.w, roi.z + roi.h); g.strokeStyle = "#ffd54a"; g.lineWidth = 1.5; g.strokeRect(a.x, a.y, b.x - a.x, b.y - a.y);
        const gr = g.createLinearGradient(0, AY + 40, 0, AY + 130); gr.addColorStop(0, "#ff5a20"); gr.addColorStop(.5, "#000"); gr.addColorStop(1, "#20a0ff");
        g.fillStyle = gr; g.fillRect(AX + 8, AY + 40, 12, 90); g.fillStyle = MUT; g.font = mono(11); g.textAlign = "left"; g.fillText("+", AX + 24, AY + 48); g.fillText("-", AX + 24, AY + 130); }
      if (sh) {                                                  /* M-line / Doppler line and gate */
        const a = toPx(beamPoint(0).x, beamPoint(0).z), b = toPx(beamPoint(D()).x, beamPoint(D()).z);
        g.strokeStyle = "#ffd54a"; g.lineWidth = 1.5; g.setLineDash([7, 6]); g.beginPath(); g.moveTo(a.x, a.y); g.lineTo(b.x, b.y); g.stroke(); g.setLineDash([]);
        if (S.mode === "PW" || S.mode === "DUPLEX") { const p = toPx(S.cur.x, S.cur.z); g.lineWidth = 2.5; g.strokeRect(p.x - 9, p.y - 5, 18, 10); }
      }
    }
    g.restore();
    if (S.mode !== "DUAL" && S.mode !== "3D") {
      /* depth ruler + focus marker */
      const step = D() > 12 ? 2 : D() > 5 ? 1 : .5;
      g.fillStyle = MUT; g.font = mono(12); g.textAlign = "right";
      for (let d = 0; d <= D() + .01; d += step) { const y = geom.top + d * geom.s; g.fillRect(AX + AW - 10, y, 8, 1); if (d % (step * 2) === 0) g.fillText(d + (d ? "" : " cm"), AX + AW - 14, y + 4); }
      const fy = geom.top + Math.min(S.focus, D()) * geom.s;
      g.fillStyle = AMB; g.beginPath(); g.moveTo(AX + AW - 30, fy); g.lineTo(AX + AW - 17, fy - 8); g.lineTo(AX + AW - 17, fy + 8); g.fill();
      /* measurements */
      g.strokeStyle = g.fillStyle = "#ffd54a"; g.lineWidth = 1.5; g.textAlign = "left"; g.font = mono(15);
      const cross = (p) => { g.beginPath(); g.moveTo(p.x - 7, p.y); g.lineTo(p.x + 7, p.y); g.moveTo(p.x, p.y - 7); g.lineTo(p.x, p.y + 7); g.stroke(); };
      S.meas.forEach((m, i) => { const a = toPx(m.a.x, m.a.z), b = toPx(m.b.x, m.b.z); cross(a); cross(b); g.setLineDash([4, 4]); g.beginPath(); g.moveTo(a.x, a.y); g.lineTo(b.x, b.y); g.stroke(); g.setLineDash([]);
        g.fillText("D" + (i + 1) + " = " + m.cm.toFixed(2) + " cm", AX + 12, AY + AH - sh - 16 - i * 20); });
      if (S.pts.length === 1) { const a = toPx(S.pts[0].x, S.pts[0].z), c = toPx(S.cur.x, S.cur.z); cross(a); g.setLineDash([4, 4]); g.beginPath(); g.moveTo(a.x, a.y); g.lineTo(c.x, c.y); g.stroke(); g.setLineDash([]);
        g.fillText(Math.hypot(S.cur.x - S.pts[0].x, S.cur.z - S.pts[0].z).toFixed(2) + " cm", c.x + 12, c.y - 10); }
      if (S.cursor) { const c = toPx(S.cur.x, S.cur.z); g.strokeStyle = "#fff"; cross(c); }
    }
    if (sh) {
      const y = AY + AH - sh;
      g.drawImage(strip, AX, y); g.strokeStyle = "#1d3340"; g.strokeRect(AX, y, AW, sh);
      g.fillStyle = "rgba(0,0,0,.75)"; g.fillRect(AX + 1, y + 1, AW - 2, 22);
      g.fillStyle = ACC; g.font = mono(13); g.textAlign = "left";
      g.fillText(S.mode === "M" ? "M-MODE (depth vs time)" : (S.mode === "CW" ? "CW" : "PW") + " SPECTRUM (velocity vs time, full scale 130 cm/s)", AX + 8, y + 16);
      if (S.mode !== "M") { g.strokeStyle = "rgba(47,184,196,.6)"; g.beginPath(); g.moveTo(AX, y + sh * .62); g.lineTo(AX + AW, y + sh * .62); g.stroke();
        const v = vesselAt(S.cur.x, S.cur.z, t); g.fillStyle = v || S.mode === "CW" ? GRN : AMB; g.textAlign = "right";
        g.fillText(S.mode === "CW" ? "whole beam line" : v ? v.n + ": peak " + Math.abs(v.v) + " cm/s " + (v.v > 0 ? "towards" : "away") : "no vessel in gate: move it with the trackball", AX + AW - 8, y + 16); }
    }
    if (S.comment) { g.fillStyle = "#ffe9a0"; g.font = mono(16); g.textAlign = "left"; g.fillText(S.comment, AX + 12, AY + 24); }
    bodyMark(g, AX + AW - 80, AY + AH - sh - 62);

    /* cine bar */
    if (S.cineAt >= 0) {
      const x = AX + 120, y = AY + AH - sh - 34, w = AW - 260;
      g.fillStyle = "rgba(10,26,34,.95)"; g.fillRect(x - 100, y - 8, w + 112, 36);
      button(g, x - 94, y - 5, 84, 30, S.cinePlay ? "PAUSE" : "PLAY", () => { S.cinePlay = !S.cinePlay; }, S.cinePlay, 14);
      g.fillStyle = "#28495a"; g.fillRect(x, y + 8, w, 5);
      const k = S.cine.length > 1 ? S.cineAt / (S.cine.length - 1) : 1; g.fillStyle = ACC; g.fillRect(x + k * w - 5, y, 10, 21);
      g.fillStyle = MUT; g.font = mono(12); g.textAlign = "left"; g.fillText("frame " + (S.cineAt + 1) + " / " + S.cine.length, x, y - 1);
      hits.push({ x: x - 6, y: y - 8, w: w + 12, h: 36, fn: (px) => seek((px - x) / w), drag: true });
    }

    /* ----- on-screen menu (same settings as the physical controls) ----- */
    const MX = 712, MW = 296, bw = 145;
    const items = [["PATIENT", "PATIENT", S.menu === "patient"], ["PROBE", "PROBE", S.menu === "probe"], ["EXAM PRESET", "BODY MARK", S.menu === "preset"], ["MEASURE", "MEASURE", S.measuring],
      ["B-MODE", "2D", S.mode === "B"], ["M-MODE", "M MODE", S.mode === "M"], ["COLOR DOPPLER", "COLOR", S.mode === "COLOR"], ["PW DOPPLER", "PW", S.mode === "PW"],
      ["FREEZE", "FREEZE", S.frozen], ["CINE", "REVIEW", S.cineAt >= 0], ["SAVE", "SAVE", false], ["REPORT", "REPORT", S.menu === "report"]];
    items.forEach(([label, key, on], i) => button(g, MX + (i % 2) * (bw + 6), AY + Math.floor(i / 2) * 48, bw, 42, label, () => press(key), on, 15));
    [["GAIN", S.gain + " %", "gain"], ["DEPTH", S.depth + " cm", "depth"], ["FOCUS", S.focus + " cm", "focus"], ["FREQ", S.freq + " MHz", "freq"]].forEach(([label, val, k], i) => {
      const y = AY + 294 + i * 46;
      button(g, MX, y, 52, 40, "\u2212", () => nudge(k, -1), false, 26);
      button(g, MX + MW - 52, y, 52, 40, "+", () => nudge(k, 1), false, 26);
      g.fillStyle = MUT; g.font = mono(13); g.textAlign = "center"; g.fillText(label, MX + MW / 2, y + 14);
      g.fillStyle = "#fff"; g.font = mono(18); g.fillText(val, MX + MW / 2, y + 35);
    });
    g.fillStyle = MUT; g.font = mono(12); g.textAlign = "left"; g.fillText("TGC  near \u2192 far (drag)", MX, AY + 492);
    for (let i = 0; i < 6; i++) {
      const x = MX + i * 50, y = AY + 500, h = 68;
      g.fillStyle = "#0e222c"; g.fillRect(x, y, 40, h); g.fillStyle = ACC; g.fillRect(x, y + h - S.tgc[i] / 100 * h, 40, S.tgc[i] / 100 * h);
      g.fillStyle = "#fff"; g.font = mono(11); g.textAlign = "center"; g.fillText(S.tgc[i], x + 20, y + h + 12);
      hits.push({ x, y: y - 4, w: 40, h: h + 8, fn: (px, py) => setTgc(i, (y + h - py) / h), drag: true });
    }
    /* message line */
    g.fillStyle = "#07131a"; g.fillRect(AX, 592, AW, 40); g.strokeStyle = "#1d3340"; g.strokeRect(AX, 592, AW, 40);
    g.fillStyle = "#e8eef4"; g.font = "18px " + SANS; g.textAlign = "left"; g.fillText(S.msg, AX + 12, 618, AW - 24);
    drawMenu(g);
  }
  function bodyMark(g, x, y) {
    g.strokeStyle = MUT; g.lineWidth = 1.5; g.beginPath(); g.arc(x + 25, y + 8, 7, 0, 7); g.moveTo(x + 10, y + 18); g.lineTo(x + 40, y + 18); g.lineTo(x + 35, y + 52); g.lineTo(x + 15, y + 52); g.closePath(); g.stroke();
    const p = { abdomen: [21, 38], cardiac: [30, 26], vascular: [30, 17], small: [25, 16] }[S.preset];
    g.fillStyle = GRN; g.fillRect(x + p[0] - 5, y + p[1] - 2, 10, 4);
  }

  /* ================= actions (one set, used by the 3D controls and by the screen) ================= */
  const STEPS = [
    ["power", "Turn ON the ultrasound machine (green POWER button)"],
    ["patient", "Enter the patient examination (PATIENT, then type a name or ID)"],
    ["probe", "Select the appropriate probe (PROBE)"],
    ["adjust", "Adjust Depth and Gain"],
    ["freeze", "FREEZE the live image"],
    ["measure", "Perform a basic measurement (MEASURE, trackball, SELECT twice)"],
    ["save", "SAVE the image"]
  ];
  const did = {};
  function done(k) {
    if (!practice || practice.done[k]) return;
    if (STEPS.findIndex((s) => s[0] === k) !== practice.at) return;        /* steps count in the documented order */
    practice.done[k] = true; practice.at++;
    if (practice.at === STEPS.length) say("Practice complete: all seven operating steps done.");
    hooks.practice(practiceState());
  }
  const practiceState = () => (practice ? { steps: STEPS.map(([k, text], i) => ({ text, done: !!practice.done[k], now: i === practice.at })), complete: practice.at === STEPS.length } : null);
  function adjusted(k) { if (!practice || practice.at !== 3) return; did[k] = true; if (did.gain && did.depth) done("adjust"); }

  function startPractice() {
    stopDemo();
    Object.assign(S, { on: false, mode: "B", frozen: false, probe: "linear", preset: "abdomen", gain: 30, depth: 8, focus: 4, freq: 7.5, zoom: 1,
      tgc: [50, 50, 50, 50, 50, 50], cursor: false, measuring: false, pts: [], meas: [], comment: "", patient: { name: "", id: "", age: "" }, menu: null, cine: [], cineAt: -1 });
    geo = null; delete did.gain; delete did.depth;
    practice = { at: 0, done: {} };
    say(""); hooks.practice(practiceState()); hooks.changed();
  }
  function stopPractice() { practice = null; if (!S.on) press("POWER"); hooks.practice(null); }

  function setTgc(i, f) { if (!S.on) return; S.tgc[i] = Math.round(clamp(f, 0, 1) * 100); say("TGC " + (i + 1) + " = " + S.tgc[i] + " %"); hooks.changed("TGC " + (i + 1)); }
  function setGain(v) { S.gain = Math.round(clamp(v, 0, 100)); say("GAIN = " + S.gain + " % (" + (S.gain > 65 ? "bright" : S.gain < 40 ? "dark" : "balanced") + ")"); adjusted("gain"); }
  function setDepth(v) {
    const p = probe(), d = clamp(Math.round(v), p.min, p.max);
    S.depth = d; clampCursor(); geo = null; stripDirty = true; say("DEPTH = " + d + " cm" + (v > p.max ? " (maximum for this probe)" : v < p.min ? " (minimum for this probe)" : "")); adjusted("depth");
  }
  function setFocus(v) { S.focus = clamp(Math.round(v * 2) / 2, .5, S.depth); say("FOCUS = " + S.focus + " cm"); }
  function setFreqIndex(i) { const f = probe().freqs; S.freq = f[clamp(i, 0, f.length - 1)]; say("FREQUENCY = " + S.freq + " MHz"); }
  function nudge(k, dir) {
    if (k === "gain") setGain(S.gain + dir * 5);
    else if (k === "depth") setDepth(S.depth + dir);
    else if (k === "focus") setFocus(S.focus + dir * (S.depth > 8 ? 1 : .5));
    else setFreqIndex(probe().freqs.indexOf(S.freq) + dir);
    hooks.changed({ gain: "GAIN KNOB", depth: "DEPTH / ZOOM", focus: "FOCUS KNOB", freq: "FREQUENCY KNOB" }[k]);
  }
  function setProbe(k) {
    S.probe = k; const p = PROBES[k];
    S.freq = k === "linear" ? 7.5 : k === "phased" ? 2.5 : 3.5;
    S.depth = clamp(preset().depth, p.min, p.max); S.focus = Math.min(preset().focus, S.depth); S.zoom = 1; S.meas = []; S.pts = []; S.cine = []; clampCursor(); geo = null; S.menu = null;
    resetStrip(); say("Probe: " + p.name); done("probe"); hooks.changed("PROBE");
  }
  function setPreset(k) {
    const p = PRESETS[k]; S.preset = k; S.gain = p.gain; S.depth = clamp(p.depth, probe().min, probe().max); S.focus = Math.min(p.focus, S.depth);
    S.meas = []; S.pts = []; S.cine = []; S.menu = null; S.cur = { x: p.vessels[0].x, z: p.vessels[0].z }; clampCursor(); geo = null; resetStrip();
    say("Exam preset: " + p.name + (probe().max < p.depth ? " (this probe cannot reach the full depth)" : "")); hooks.changed("BODY MARK");
  }
  function setMode(m) {
    if (m === "DUAL") S.dualT = S.t;
    S.mode = m; geo = null; S.menu = null;
    if (["PW", "M", "CW", "DUPLEX", "COLOR"].includes(m) && !vesselAt(S.cur.x, S.cur.z, S.t)) { const v = preset().vessels.find((q) => depthOf(q.x, q.z) >= 0); if (v) S.cur = { x: v.x, z: v.z }; }
    if (stripH()) resetStrip();
    say("Mode: " + MODE_LABEL[m] + (stripH() ? " - move the line with the trackball" : ""));
  }
  function toggleFreeze() {
    S.frozen = !S.frozen; if (!S.frozen) { S.cineAt = -1; S.cinePlay = false; }
    say(S.frozen ? "Image frozen" : "Live image"); if (S.frozen) done("freeze");
  }
  function cine() {
    if (S.cineAt >= 0) { S.cineAt = -1; S.cinePlay = false; say("Cine closed (image still frozen)"); return; }
    if (S.cine.length < 2) { say("No stored frames yet: let the live image run"); return; }
    S.frozen = true; S.cineAt = S.cine.length - 1; say("CINE: turn a knob, roll the trackball or drag the bar"); done("freeze");
  }
  function seek(f) { if (S.cineAt < 0) return; S.cineAt = Math.round(clamp(f, 0, 1) * (S.cine.length - 1)); S.cinePlay = false; }
  function stepCine(n) { S.cineAt = clamp(S.cineAt + n, 0, S.cine.length - 1); S.cinePlay = false; say("Cine frame " + (S.cineAt + 1)); }
  function point() {                                           /* place a measurement point at the cursor */
    if (!S.cursor) { S.cursor = true; S.measuring = true; say("Cursor on: move it with the trackball, then press SELECT"); return; }
    S.measuring = true; S.pts.push({ x: S.cur.x, z: S.cur.z });
    if (S.pts.length < 2) { say("First point placed: move the cursor, then press SELECT again"); return; }
    addMeasure(S.pts[0], S.pts[1]); S.pts = [];
  }
  function addMeasure(a, b) {
    const cm = Math.hypot(a.x - b.x, a.z - b.z);
    if (cm < .05) { say("Move the cursor before placing the second point"); return; }
    S.meas.push({ a, b, cm }); if (S.meas.length > 3) S.meas.shift();
    S.measuring = false; say("Distance = " + cm.toFixed(2) + " cm"); done("measure");
  }
  function auto() {
    const t = tNow(), P = preset();
    const list = P.vessels.map((v) => ({ n: v.n, x: v.x, z: v.z, r: rad(v, t) })).concat(P.cysts.map((c) => ({ n: c.n, x: c.x, z: c.z, r: c.rx })))
      .filter((q) => depthOf(q.x - q.r, q.z) >= 0 && depthOf(q.x + q.r, q.z) >= 0).sort((a, b) => b.r - a.r);
    if (!list.length) { say("Nothing fully in view: change the depth or probe"); return; }
    const q = list[0]; addMeasure({ x: q.x - q.r, z: q.z }, { x: q.x + q.r, z: q.z }); say("AUTO: " + q.n + " diameter = " + (2 * q.r).toFixed(2) + " cm");
  }
  const stamp = () => new Date().toLocaleTimeString("en-GB");
  function record(img) {
    const r = { time: stamp(), patient: { ...S.patient }, probe: probe().name, preset: preset().name, mode: MODE_LABEL[S.mode],
      settings: { gain: S.gain, depth: S.depth, focus: S.focus, freq: S.freq, tgc: S.tgc.slice() }, measurements: S.meas.map((m) => +m.cm.toFixed(2)), comment: S.comment, img };
    S.saved.unshift(r); S.saved.length = Math.min(S.saved.length, 6);
    try { localStorage.setItem(STORE_KEY, JSON.stringify(S.saved.map((q) => ({ ...q, _el: undefined })))); return true; } catch (e) { return false; }
  }
  function snapshot(scale) {
    const menu = S.menu; S.menu = null; if (screenCanvas) draw(screenCanvas.getContext("2d")); S.menu = menu;
    const c = document.createElement("canvas"); c.width = AW * scale; c.height = AH * scale;
    c.getContext("2d").drawImage(screenCanvas, AX, AY, AW, AH, 0, 0, c.width, c.height); return c;
  }
  function save() {
    if (!screenCanvas) return;
    const kept = record(snapshot(.45).toDataURL("image/jpeg", .7));
    say("IMAGE SAVED (" + S.saved.length + " record" + (S.saved.length > 1 ? "s" : "") + ")" + (kept ? "" : " - kept until the page closes") + ". See REPORT."); done("save");
  }
  function print() {
    if (!screenCanvas) return;
    const a = document.createElement("a"); a.href = snapshot(1).toDataURL("image/png");
    a.download = "ultrasound-image-" + (S.patient.id || "study") + ".png"; a.click(); say("Image exported as PNG");
  }

  function press(name) {
    if (name === "POWER") {
      S.on = !S.on; S.menu = null; S.cineAt = -1; S.cinePlay = false;
      if (S.on) { S.frozen = false; say("Machine ON"); done("power"); }
      return S.on ? "Machine ON" : "Machine OFF (standby)";
    }
    if (!S.on) return "The machine is off: press POWER first";
    if (name.startsWith("TGC")) return "Drag the slider to change this depth band";
    if (MODE_KEY[name]) setMode(MODE_KEY[name]);
    else switch (name) {
      case "GAIN": setGain(S.gain >= 100 ? 30 : S.gain + 10); break;
      case "DEPTH": setDepth(S.depth >= probe().max ? probe().min : S.depth + (probe().max > 8 ? 2 : 1)); break;
      case "FOCUS": setFocus(S.focus + 2 > S.depth ? 1 : S.focus + 2); break;
      case "FREQ": setFreqIndex((probe().freqs.indexOf(S.freq) + 1) % probe().freqs.length); break;
      case "ZOOM": S.zoom = S.zoom === 1 ? 1.5 : S.zoom === 1.5 ? 2 : 1; geo = null; clampCursor(); stripDirty = true; say("ZOOM x" + S.zoom); break;
      case "FREEZE": toggleFreeze(); break;
      case "REVIEW": cine(); break;
      case "PATIENT": S.menu = S.menu === "patient" ? null : "patient"; say("Type with your keyboard or the on-screen keys (Tab = next field)"); break;
      case "PROBE": S.menu = S.menu === "probe" ? null : "probe"; say("Choose a transducer on the screen"); break;
      case "BODY MARK": S.menu = S.menu === "preset" ? null : "preset"; say("Choose the examination type on the screen"); break;
      case "COMMENT": S.menu = S.menu === "comment" ? null : "comment"; say("Type the annotation"); break;
      case "REPORT": S.menu = S.menu === "report" ? null : "report"; say("Examination report"); break;
      case "EXIT":
        if (S.menu) { if (S.menu === "patient" && (S.patient.name || S.patient.id)) { say("Patient: " + (S.patient.name || S.patient.id)); done("patient"); } else say("Menu closed"); S.menu = null; }
        else if (S.cineAt >= 0) cine(); else { S.measuring = false; S.pts = []; say("Nothing to close"); }
        break;
      case "MEASURE": S.measuring = !S.measuring; S.pts = []; if (S.measuring) S.cursor = true; say(S.measuring ? "MEASURE: trackball to the first point, then SELECT" : "Measurement tool closed"); break;
      case "CALIPER": point(); break;
      case "SELECT":
        if (S.measuring) point();
        else { const p = toPx(S.cur.x, S.cur.z); if (S.cursor) say("Selected point: " + S.cur.z.toFixed(1) + " cm deep" + (vesselAt(S.cur.x, S.cur.z, S.t) ? " (" + vesselAt(S.cur.x, S.cur.z, S.t).n + ")" : "")); else { S.cursor = true; say("Cursor on"); } void p; }
        break;
      case "CURSOR": S.cursor = !S.cursor; if (!S.cursor) { S.measuring = false; S.pts = []; } say(S.cursor ? "Cursor on" : "Cursor hidden"); break;
      case "AUTO": auto(); break;
      case "CLEAR": S.meas = []; S.pts = []; S.measuring = false; S.cursor = false; S.comment = ""; say("Measurements and comment cleared"); break;
      case "SAVE": save(); break;
      case "STORE": record(null); say("Examination data stored. See REPORT."); break;
      case "PRINT": print(); break;
    }
    hooks.changed(name);
    return S.msg;
  }

  /* ---------- knobs, trackball ---------- */
  const KNOB_POS = {
    "GAIN KNOB": () => S.gain / 100,
    "DEPTH / ZOOM": () => (S.depth - probe().min) / (probe().max - probe().min),
    "FOCUS KNOB": () => S.focus / S.depth,
    "FREQUENCY KNOB": () => probe().freqs.indexOf(S.freq) / (probe().freqs.length - 1)
  };
  const knobAcc = {};
  function turn(name, delta) {                                 /* delta: fraction of the knob's range */
    if (!S.on) return "The machine is off: press POWER first";
    knobAcc[name] = (knobAcc[name] || 0) + delta;
    const p = probe();
    if (S.cineAt >= 0) { const n = Math.trunc(knobAcc[name] * 40); if (n) { stepCine(n); knobAcc[name] = 0; } return S.msg; }
    const unit = { "GAIN KNOB": .01, "DEPTH / ZOOM": 1 / (p.max - p.min), "FOCUS KNOB": .5 / S.depth, "FREQUENCY KNOB": .2 }[name];
    const n = Math.trunc(knobAcc[name] / unit);
    if (n) {
      knobAcc[name] -= n * unit;
      if (name === "GAIN KNOB") setGain(S.gain + n);
      else if (name === "DEPTH / ZOOM") setDepth(S.depth + n);
      else if (name === "FOCUS KNOB") setFocus(S.focus + n * .5);
      else setFreqIndex(p.freqs.indexOf(S.freq) + n);
    }
    return S.msg;
  }
  function ball(dx, dy) {                                      /* dx, dy in screen pixels of mouse movement */
    if (!S.on) return "The machine is off: press POWER first";
    if (S.cineAt >= 0) { knobAcc.ball = (knobAcc.ball || 0) + dx / 8; const n = Math.trunc(knobAcc.ball); if (n) { stepCine(n); knobAcc.ball -= n; } return S.msg; }
    const g = layout();
    S.cur.x += dx * 2 / g.s; S.cur.z += dy * 2 / g.s; clampCursor();
    if (!stripH() && S.mode !== "COLOR") S.cursor = true; else if (S.measuring) S.cursor = true;
    stripDirty = true;
    say("Cursor: " + S.cur.z.toFixed(1) + " cm deep");
    return S.msg;
  }

  /* ---------- touch screen ---------- */
  const hitAt = (x, y) => { for (let i = hits.length - 1; i >= 0; i--) { const h = hits[i]; if (x >= h.x && x <= h.x + h.w && y >= h.y && y <= h.y + h.h) return h; } return null; };
  const onImage = (x, y) => S.on && !S.menu && S.mode !== "DUAL" && S.mode !== "3D" && x >= AX && x <= AX + AW && y >= AY && y <= AY + AH - stripH();
  const touchable = (x, y) => !!hitAt(x, y) || onImage(x, y);
  function screen(type, x, y) {
    if (type === "down") {
      const h = hitAt(x, y);
      if (h) { drag = h.drag ? h : null; h.fn(x, y); if (!h.drag) hooks.changed(); return; }
      if (onImage(x, y)) { const c = toCm(x, y); S.cur = c; clampCursor(); S.cursor = true; stripDirty = true; if (S.measuring) point(); else say("Cursor: " + S.cur.z.toFixed(1) + " cm deep"); drag = { image: true }; }
    } else if (type === "move" && drag) {
      if (drag.image) { if (!S.measuring) { S.cur = toCm(x, y); clampCursor(); stripDirty = true; } } else drag.fn(x, y);
    } else if (type === "up") { if (drag && stripDirty && stripH()) resetStrip(); drag = null; }
  }

  /* ---------- time ---------- */
  function tick(now) {
    const dt = last ? Math.min(.2, (now - last) / 1000) : 0; last = now;
    if (!S.on) return;
    if (!S.frozen) {
      S.t += dt;
      if (now - lastCine > 90) { lastCine = now; S.cine.push(S.t); if (S.cine.length > 60) S.cine.shift(); }
      if (stripH()) { acc += dt * 40; const n = Math.floor(acc); if (n) { acc -= n; stripColumns(Math.min(n, 12), 1 / 40); } }
    } else if (S.cinePlay && S.cineAt >= 0 && now - lastCine > 90) { lastCine = now; S.cineAt = (S.cineAt + 1) % S.cine.length; }
  }

  /* ---------- demonstrations ---------- */
  function stopDemo() { demoTimers.forEach(clearTimeout); demoTimers = []; }
  function demo(id) {
    const d = DEMOS[id]; if (!d) return;
    stopDemo();
    if (d.sweep === "practice") { startPractice(); return d; }
    if (!S.on) press("POWER");
    if (practice) { practice = null; hooks.practice(null); }
    S.menu = null; if (S.frozen) toggleFreeze(); if (S.mode !== "B") setMode("B");
    const at = (ms, fn) => demoTimers.push(setTimeout(() => { fn(); hooks.changed(); }, ms));
    const seq = (list, every) => list.forEach((fn, i) => at(600 + i * every, fn));
    if (d.sweep === "depth") { const b = S.depth; seq([() => setDepth(b + 2), () => setDepth(b + 5), () => setDepth(b - 3), () => setDepth(b - 7), () => setDepth(b)], 1200); }
    if (d.sweep === "gain") { const b = S.gain; seq([() => setGain(75), () => setGain(95), () => setGain(35), () => setGain(15), () => setGain(b)], 1200); }
    if (d.sweep === "tgcfocus") seq([() => [3, 4, 5].forEach((i) => setTgc(i, .9)), () => [3, 4, 5].forEach((i) => setTgc(i, .1)), () => [3, 4, 5].forEach((i) => setTgc(i, .5)),
      () => setFocus(2), () => setFocus(S.depth * .5), () => setFocus(S.depth * .85), () => setFocus(preset().focus)], 1200);
    if (d.sweep === "cine") { at(2500, toggleFreeze); at(3800, () => { cine(); S.cinePlay = true; }); }
    if (d.sweep === "measure") { at(800, toggleFreeze); at(1700, auto); }
    if (d.sweep === "modes") seq([() => setMode("B"), () => setMode("M"), () => setMode("COLOR"), () => setMode("PW")], 3200);
    say(d.say);
    return d;
  }

  return {
    state: S, draw, tick, press, turn, ball, screen, touchable, setTgc, demo, startPractice, stopPractice, practiceState,
    knobPos: (n) => clamp(KNOB_POS[n](), 0, 1),
    lit(name) {
      if (name === "POWER") return S.on;
      if (!S.on) return false;
      if (MODE_KEY[name]) return MODE_KEY[name] === S.mode;
      return (name === "FREEZE" && S.frozen) || (name === "REVIEW" && S.cineAt >= 0) || (name === "MEASURE" && S.measuring) || (name === "CURSOR" && S.cursor) || (name === "ZOOM" && S.zoom > 1) ||
        (name === "PATIENT" && S.menu === "patient") || (name === "PROBE" && S.menu === "probe") || (name === "BODY MARK" && S.menu === "preset") || (name === "COMMENT" && S.menu === "comment") || (name === "REPORT" && S.menu === "report");
    },
    key(e) { if (S.on && (S.menu === "patient" || S.menu === "comment")) return typeKey(e.key); if (e.key === "Escape" && S.menu) { press("EXIT"); return true; } return false; },
    destroy() { stopDemo(); }
  };
}

/* ================= section entry: the existing console + this driver ================= */
let app = null;
export async function mount(container) {
  if (app) return;
  const consoleModule = await import("./console3d.js");
  if (app) return;
  app = { consoleModule };
  consoleModule.mount(container, { driver: (hooks) => { const drv = createDriver(hooks); app.driver = drv; return drv; }, onApi: (api) => { app.api = api; } });
  /* "Show on the machine" button under each topic of the lesson */
  const body = document.getElementById("infoBody"), tabs = document.getElementById("infoTabs");
  const bar = document.createElement("div"); bar.className = "dc-bar";
  const show = document.createElement("button"); show.type = "button"; show.className = "dc-btn";
  bar.appendChild(show); body.before(bar);
  const current = () => { const i = [...tabs.children].findIndex((b) => b.classList.contains("active") || b.getAttribute("aria-selected") === "true"); return "t" + (Math.max(0, i) + 1); };
  const label = () => { show.textContent = current() === "t10" ? "\u25B6 Start the guided practice on the machine" : "\u25B6 Show this on the machine"; };
  show.onclick = () => { app.api.demo(current()); container.scrollIntoView({ behavior: "smooth", block: "nearest" }); };
  const mo = new MutationObserver(label); mo.observe(tabs, { childList: true, subtree: true, attributes: true }); label();
  app.cleanup = () => { mo.disconnect(); bar.remove(); };
}
export function unmount() {
  if (!app) return;
  if (app.cleanup) app.cleanup();
  app.consoleModule.unmount();
  app = null;
}
