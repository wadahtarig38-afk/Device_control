/* Device Control - standalone copy of this section of the Virtual Medical Imaging Lab. */
const DATA = {
  ultrasound: {
    name: "Ultrasound",
    groups: [
      { label: "Practical Groups", items: [
        { id: 20, title: "Device Control", model: "devicecontrol",
          content: {
            dir: "ltr",
            tabs: [["t1", "1. Introduction"], ["t2", "2. Main Control Panel"], ["t3", "3. Basic Controls"], ["t4", "4. Depth Control"], ["t5", "5. Gain Control"], ["t6", "6. TGC and Focus"], ["t7", "7. Freeze and Cine"], ["t8", "8. Measurement and Save"], ["t9", "9. Imaging Modes"], ["t10", "10. Practical Demonstration"]],
            t1: "What Is Device Control?\nDevice control refers to the buttons, knobs, trackball, keyboard, and other input interfaces used by the operator to manage and operate an ultrasound machine.\n\nPurpose\n• Provides access to the system's main functions and examination settings.\n• Enables the operator to select imaging options and manage the examination workflow.",
            t2: "Main Components\n\n• Power Button: Turns the ultrasound machine ON and OFF.\n• Keyboard: Used to enter patient information and examination details.\n• Trackball: Moves the cursor and allows the operator to select on-screen options.\n• Control Knobs: Adjust different imaging and system settings.\n• Touch Screen: Provides access to menus and functions, when available.\n\nIn this lab: the console's keyboard entry is done with your computer keyboard or the on-screen keys (PATIENT).",
            t3: "The following controls are commonly used during the initial setup of an ultrasound examination.\n\n• Patient: Enter patient information.\n• Probe Selection: Select the appropriate transducer.\n• Exam Preset: Choose the examination type.\n• Freeze: Temporarily stop the live image.\n• Save: Store the selected image or examination data.\n\nOn this console: Probe Selection = PROBE key, Exam Preset = BODY MARK key.",
            t4: "Depth control determines how deep the ultrasound image displays internal structures.\n\n• Increasing Depth: Displays deeper tissues and structures.\n• Decreasing Depth: Focuses the display on more superficial structures.\n\nTry it: DEPTH key, DEPTH / ZOOM knob, or − / + on the screen. Watch the depth scale on the right of the image.",
            t5: "Gain adjusts the overall brightness of the ultrasound image by changing the amplification of the received echoes.\n\n• Increasing Gain: Makes the image brighter.\n• Decreasing Gain: Makes the image darker.\n\nTry it: GAIN key, GAIN knob, or − / + on the screen.",
            t6: "TGC (Time Gain Compensation)\nTGC adjusts image brightness at different depths to compensate for the reduction in echo strength as ultrasound waves travel through tissue.\n\nFocus Control\nFocus control improves image clarity at a selected depth by positioning the focal zone where detailed visualization is required.\n\nTry it: drag the six TGC sliders (left = near, right = far); turn the FOCUS knob and follow the amber marker.",
            t7: "Freeze Button\nStops the live ultrasound image temporarily.\n\nCine Function\nAllows the operator to review previously acquired frames stored temporarily in the system.\n\nOn this console: Cine = REVIEW key.",
            t8: "Measurement Controls\nUsed to measure distances and dimensions on ultrasound images.\n\nSave Button\nUsed to store ultrasound images or examination data for documentation and later review.\n\nTry it: MEASURE, move the cursor with the trackball, SELECT, move, SELECT. Then SAVE and open REPORT.",
            t9: "Main imaging modes include:\n\n• B-Mode: Produces two-dimensional grayscale images of anatomical structures.\n• M-Mode: Displays motion over time, commonly used to assess moving structures.\n• Color Doppler: Displays blood-flow direction and velocity information using color.\n• PW Doppler: Measures blood-flow velocity at a selected location.\n\nKeys: 2D = B-Mode, M MODE, COLOR, PW. The Doppler pictures here are simulations for learning.",
            t10: "Basic Operating Steps\n\n1. Turn ON the ultrasound machine.\n2. Select or enter the patient examination.\n3. Select the appropriate probe (transducer).\n4. Adjust Depth and Gain to obtain a suitable image.\n5. Use Freeze to stop the live image.\n6. Perform a basic measurement.\n7. Save the image or relevant examination data.\n\nConclusion\nThe control panel is essential for operating an ultrasound machine and optimizing image quality. Understanding the basic controls, image adjustment functions, imaging modes, and examination workflow supports effective and consistent system operation."
          } }
      ] }
    ]
  }
};

const FIELDS = [
  ["definition", "Definition"],
  ["function", "Function"],
  ["principle", "Working Principle"],
  ["components", "Internal Components"],
  ["relations", "Relation to Other Parts"],
  ["faults", "Faults & Maintenance"],
  ["images", "Images"]
];

const state = { device: "ultrasound", comp: null, field: "definition", query: "" };
const $ = (id) => document.getElementById(id);

/* ---------- اختيار الجهاز ---------- */
function renderDevices() {
  const box = $("deviceTabs");
  box.textContent = "";
  Object.keys(DATA).forEach((key) => {
    const b = document.createElement("button");
    b.textContent = key === "ultrasound" ? "Ultrasound" : "MRI";
    b.className = key === state.device ? "active" : "";
    b.onclick = () => {
      state.device = key;
      state.comp = null;
      unmountModel();
      document.body.dataset.device = key;
      renderDevices(); renderList(); renderInfo();
    };
    box.appendChild(b);
  });
}

/* ---------- قائمة الأجزاء ---------- */
function renderList() {
  const box = $("componentList");
  box.textContent = "";
  const q = state.query.trim().toLowerCase();
  const flat = [].concat(...DATA[state.device].groups.map((g) => g.items));
  const numOf = (c) => (state.device === "ultrasound" ? flat.indexOf(c) + 1 : c.id);   /* ultrasound topics are numbered 1.. in menu order */
  DATA[state.device].groups.forEach((g) => {
    const items = g.items.filter((c) => !q || c.title.toLowerCase().includes(q) || String(c.id) === q || String(numOf(c)) === q);
    if (!items.length) return;
    const h = document.createElement("div");
    h.className = "group-title";
    h.textContent = g.label;
    box.appendChild(h);
    items.forEach((c) => {
      const b = document.createElement("button");
      b.className = "comp-btn" + (state.comp === c ? " active" : "");
      b.innerHTML = '<span class="g"></span><span class="t"></span>';
      b.querySelector(".g").textContent = numOf(c);
      b.querySelector(".t").textContent = c.title;
      if (c.confirmed === false) {
        const w = document.createElement("span");
        w.className = "warn";
        w.textContent = "?";
        w.title = "This topic needs confirmation";
        b.appendChild(w);
      }
      b.onclick = () => selectComp(c);
      box.appendChild(b);
    });
  });
}

function selectComp(c) {
  state.comp = c;
  state.field = ((c.content && c.content.tabs) || FIELDS)[0][0];
  renderList(); renderInfo(); loadVideo(c);
  unmountModel();
  mountDeviceControl();
}

function unmountModel() {
  if (deviceControlModule) deviceControlModule.unmount();
  document.querySelectorAll("#viewer3d .load-error").forEach((e) => e.remove());
}

/* shows the real reason on the page when a 3D section fails, instead of an empty view */
function showLoadError(err) {
  const viewer = $("viewer3d");
  let box = viewer.querySelector(".load-error");
  if (!box) { box = document.createElement("div"); box.className = "load-error"; box.dir = "ltr"; viewer.appendChild(box); }
  box.textContent = "3D error: " + ((err && (err.message || err.reason && err.reason.message)) || String(err));
}
["error", "unhandledrejection"].forEach((type) => window.addEventListener(type, (e) => {
  if (state.comp && state.comp.model === "devicecontrol") showLoadError(e.error || e.reason || e.message);
}));

/* ---------- Device Control (group 20): the existing console, fully functional ---------- */
let deviceControlModule = null;
async function mountDeviceControl() {
  const viewer = $("viewer3d"), hint = $("viewerHint");
  hint.textContent = "Loading the 3D console…";
  try {
    deviceControlModule = deviceControlModule || await import("./devicecontrol.js");
    if (!state.comp || state.comp.model !== "devicecontrol") return;
    await deviceControlModule.mount(viewer);
    if (!state.comp || state.comp.model !== "devicecontrol") { deviceControlModule.unmount(); return; }
    hint.textContent = "Press buttons, drag knobs, sliders and trackball, or touch the screen. Drag the background to rotate.";
  } catch (err) {
    console.error(err);
    showLoadError(err);
    hint.textContent = "Could not load the 3D model. Run the project through a local server and check the internet connection (Three.js).";
  }
}

/* ---------- لوحة المعلومات ---------- */
function renderInfo() {
  const c = state.comp;
  $("viewerTitle").textContent = c ? c.title : "Select a part from the list";
  if (!(c && c.model)) $("viewerHint").textContent = c ? "3D model (Three.js) placeholder for this part" : "The 3D model will appear here";
  $("compTitle").textContent = c ? c.title : "Part Information";
  $("compStatus").textContent = c && c.confirmed === false ? "Note: this topic needs confirmation from the original groups list." : "";

  const tabs = $("infoTabs");
  tabs.textContent = "";
  const body = $("infoBody");
  body.textContent = "";

  if (!c) {
    body.innerHTML = '<p class="empty">Select a part from the list to view its definition, function, and working principle.</p>';
    return;
  }
  ((c.content && c.content.tabs) || FIELDS).forEach(([key, label]) => {
    const b = document.createElement("button");
    b.textContent = label;
    b.className = key === state.field ? "active" : "";
    b.onclick = () => { state.field = key; renderInfo(); };
    tabs.appendChild(b);
  });

  const value = c.content && c.content[state.field];
  if (state.field === "images" && value && value.length) {
    value.forEach((src) => { const i = document.createElement("img"); i.src = src; i.alt = c.title; body.appendChild(i); });
  } else if (value && typeof value === "object" && typeof value.html === "string") {
    const d = document.createElement("div");
    d.innerHTML = value.html;
    if (c.content.dir) { d.dir = c.content.dir; d.style.textAlign = "left"; }
    body.appendChild(d);
  } else if (value && typeof value === "string") {
    const p = document.createElement("p");
    p.textContent = value;
    if (c.content.dir) { p.dir = c.content.dir; p.style.textAlign = "left"; }
    if (c.content.bidi) p.className = "bidi";
    body.appendChild(p);
  } else {
    body.innerHTML = '<p class="empty">Content is being prepared by the responsible group.</p>';
  }
  if (c.content && c.content.onRender) c.content.onRender(body, state.field);
}

/* ---------- الفيديو ---------- */
function loadVideo(c) {
  const player = $("player"), msg = $("videoMsg");
  if (!c.video) {
    player.removeAttribute("src");
    player.load();
    msg.textContent = "No video for this part yet.";
    return;
  }
  msg.textContent = "";
  player.onerror = () => { msg.textContent = "File videos/" + c.video + ".mp4 was not found — place it inside the videos folder."; };
  player.src = "videos/" + c.video + ".mp4";
  player.load();
}

/* ---------- تشغيل ---------- */
$("search").addEventListener("input", (e) => { state.query = e.target.value; renderList(); });
renderDevices();
renderList();
renderInfo();

/* standalone project: open the section directly */
selectComp(DATA.ultrasound.groups[0].items[0]);
