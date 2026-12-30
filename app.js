const stage = document.getElementById("stage");
const video = document.getElementById("camera");
const statusText = document.getElementById("statusText");
const cameraButton = document.getElementById("cameraButton");
const startButton = document.getElementById("startButton");
const desktop = document.getElementById("desktop");
let cameraStream = null;
let panelCount = 1;

async function enableCamera() {
  if (!navigator.mediaDevices?.getUserMedia) {
    statusText.textContent = "Camera needs HTTPS or localhost";
    return;
  }
  try {
    cameraStream = await navigator.mediaDevices.getUserMedia({
      video: { facingMode: "user", width: { ideal: 1280 }, height: { ideal: 720 } },
      audio: false
    });
    video.srcObject = cameraStream;
    await video.play();
    stage.classList.add("camera-on");
    statusText.textContent = "Camera is on";
    cameraButton.textContent = "Camera on";
  } catch (error) {
    statusText.textContent = error.name === "NotAllowedError" ? "Camera permission denied" : "Camera unavailable";
  }
}
cameraButton.addEventListener("click", enableCamera);
startButton.addEventListener("click", enableCamera);

function makeDraggable(panel, handle) {
  let pointerId = null, startX = 0, startY = 0, originX = 0, originY = 0;
  handle.addEventListener("pointerdown", event => {
    if (event.target.closest("button")) return;
    const rect = panel.getBoundingClientRect();
    const parent = desktop.getBoundingClientRect();
    pointerId = event.pointerId;
    startX = event.clientX;
    startY = event.clientY;
    originX = rect.left - parent.left;
    originY = rect.top - parent.top;
    panel.style.left = originX + "px";
    panel.style.top = originY + "px";
    panel.style.transform = "none";
    handle.setPointerCapture(pointerId);
  });
  handle.addEventListener("pointermove", event => {
    if (pointerId !== event.pointerId) return;
    const maxX = Math.max(0, desktop.clientWidth - panel.offsetWidth);
    const maxY = Math.max(0, desktop.clientHeight - 55);
    panel.style.left = Math.min(maxX, Math.max(0, originX + event.clientX - startX)) + "px";
    panel.style.top = Math.min(maxY, Math.max(0, originY + event.clientY - startY)) + "px";
  });
  handle.addEventListener("pointerup", event => {
    if (pointerId === event.pointerId) pointerId = null;
  });
}
function wirePanel(panel) {
  const bar = panel.querySelector(".window-bar");
  makeDraggable(panel, bar);
  panel.querySelector(".close")?.addEventListener("click", () => panel.remove());
  panel.querySelector(".minimize")?.addEventListener("click", () => panel.classList.toggle("hidden"));
  panel.querySelector(".maximize")?.addEventListener("click", () => panel.classList.toggle("expanded"));
}
wirePanel(document.getElementById("mainWindow"));
document.getElementById("minimizeButton").addEventListener("click", () => document.getElementById("mainWindow").classList.add("hidden"));
document.getElementById("maximizeButton").addEventListener("click", () => {
  const panel = document.getElementById("mainWindow");
  panel.classList.toggle("expanded");
  if (panel.classList.contains("expanded")) {
    panel.style.left = "8px"; panel.style.top = "8px"; panel.style.width = "min(620px, calc(100% - 16px))";
  } else {
    panel.style.left = "50%"; panel.style.top = "50%"; panel.style.width = "min(430px, calc(100vw - 36px))"; panel.style.transform = "translate(-50%,-50%)";
  }
});
document.getElementById("closeButton").addEventListener("click", () => document.getElementById("mainWindow").remove());
document.getElementById("homeButton").addEventListener("click", () => {
  const panel = document.getElementById("mainWindow");
  if (panel) panel.classList.remove("hidden");
});
function createPanel(title) {
  panelCount++;
  const panel = document.createElement("article");
  panel.className = "window";
  panel.style.left = Math.min(70 + panelCount * 28, Math.max(20, desktop.clientWidth - 390)) + "px";
  panel.style.top = Math.min(55 + panelCount * 24, Math.max(20, desktop.clientHeight - 260)) + "px";
  panel.style.transform = "none";
  let body = title === "Notes"
    ? '<textarea aria-label="Your notes" placeholder="Write something..." style="width:100%;height:110px;resize:vertical;background:#111a28;color:#fff;border:1px solid #344158;border-radius:9px;padding:10px;font:13px inherit"></textarea>'
    : title === "Clock"
      ? '<div style="font-size:36px;font-weight:750;letter-spacing:-2px" class="clock-face">--:--:--</div><p>Local device time</p>'
      : '<p>Your browser panel is ready for a future embedded web view.</p><div class="demo-card"><span class="demo-icon">◎</span><div><b>Browser module</b><small>Coming in a later build</small></div></div>';
  panel.innerHTML = '<div class="window-bar"><div class="window-title"><span class="window-symbol">◈</span> AN VR · ' + title + '</div><div class="window-actions"><button class="window-action close" aria-label="Close">×</button></div></div><div class="window-content"><div class="panel-kicker">FLOATING PANEL</div><h2>' + title + '</h2>' + body + '</div>';
  desktop.appendChild(panel);
  wirePanel(panel);
  if (title === "Clock") {
    const face = panel.querySelector(".clock-face");
    const update = () => { if (face.isConnected) face.textContent = new Date().toLocaleTimeString(); };
    update(); setInterval(update, 1000);
  }
}
document.querySelectorAll("[data-create]").forEach(button => {
  button.addEventListener("click", () => createPanel(button.dataset.create));
});
document.getElementById("resetButton").addEventListener("click", () => {
  desktop.innerHTML = "";
  panelCount = 0;
  const original = document.createElement("article");
  original.className = "window";
  original.id = "mainWindow";
  original.innerHTML = '<div class="window-bar"><div class="window-title"><span class="window-symbol">◈</span> AN VR · Welcome</div><div class="window-actions"><button class="window-action close" aria-label="Close">×</button></div></div><div class="window-content"><div class="panel-kicker">YOUR FIRST SPACE</div><h2>Welcome to AN VR</h2><p>This is your first floating panel. Move it around the camera view and create more panels from the dock.</p><div class="demo-card"><span class="demo-icon">✦</span><div><b>Spatial workspace</b><small>Browser prototype · Phase 1</small></div><span class="live-tag">READY</span></div></div>';
  desktop.appendChild(original); wirePanel(original);
});
window.addEventListener("beforeunload", () => cameraStream?.getTracks().forEach(track => track.stop()));
