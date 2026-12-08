const { app, BrowserWindow, shell, dialog } = require("electron");
const { spawn } = require("child_process");
const path = require("path");
const http = require("http");
const https = require("https");
const fs = require("fs");
const zlib = require("zlib");
const crypto = require("crypto");

const EMBEDDED_OUT_DIR = path.join(__dirname, "out");
const NATIVE_VERSION = app.getVersion();

let activeWebDir = EMBEDDED_OUT_DIR;
let activeBundleVersion = null;
let aktifLocalUrl = null;
let indirilenGuncellemeYolu = null;
let hazirBundleBilgisi = null;
let watchdogTimer = null;

const MIME_TYPES = {
  ".html": "text/html; charset=utf-8",
  ".js": "application/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".webp": "image/webp",
  ".svg": "image/svg+xml",
  ".ico": "image/x-icon",
  ".woff": "font/woff",
  ".woff2": "font/woff2",
  ".ttf": "font/ttf",
  ".otf": "font/otf",
  ".wasm": "application/wasm",
  ".txt": "text/plain; charset=utf-8",
};

function compareSemver(a, b) {
  const pa = String(a || "0")
    .replace(/^v/i, "")
    .split(".")
    .map((n) => parseInt(n, 10) || 0);
  const pb = String(b || "0")
    .replace(/^v/i, "")
    .split(".")
    .map((n) => parseInt(n, 10) || 0);
  const len = Math.max(pa.length, pb.length);
  for (let i = 0; i < len; i++) {
    const va = pa[i] || 0;
    const vb = pb[i] || 0;
    if (va > vb) return 1;
    if (va < vb) return -1;
  }
  return 0;
}

function getOtaRoot() {
  const dir = path.join(app.getPath("userData"), "ota-bundles");
  if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
  return dir;
}

function getOtaStatePath() {
  return path.join(getOtaRoot(), "state.json");
}

function readOtaState() {
  try {
    const p = getOtaStatePath();
    if (fs.existsSync(p)) {
      const parsed = JSON.parse(fs.readFileSync(p, "utf8"));
      if (parsed && typeof parsed === "object") return parsed;
    }
  } catch {}
  return {
    activeVersion: null,
    activeDir: null,
    previousVersion: null,
    previousDir: null,
    pendingVersion: null,
    pendingBootCount: 0,
    failedVersions: [],
  };
}

function writeOtaState(state) {
  try {
    fs.writeFileSync(getOtaStatePath(), JSON.stringify(state, null, 2), "utf8");
  } catch {}
}

function eskiBundleKlasorleriniTemizle(state) {
  try {
    const root = getOtaRoot();
    const korunanlar = new Set(
      [state.activeDir, state.previousDir]
        .filter(Boolean)
        .map((d) => path.resolve(d))
    );
    for (const entry of fs.readdirSync(root)) {
      if (entry === "state.json") continue;
      const fullPath = path.resolve(root, entry);
      if (!korunanlar.has(fullPath)) {
        fs.rmSync(fullPath, { recursive: true, force: true });
      }
    }
  } catch {}
}

function otaGeriAl(mainWindow) {
  const state = readOtaState();
  const failed = Array.isArray(state.failedVersions) ? [...state.failedVersions] : [];
  if (state.activeVersion && !failed.includes(state.activeVersion)) {
    failed.push(state.activeVersion);
  }

  const oncekiGecerli =
    state.previousDir &&
    state.previousVersion &&
    compareSemver(state.previousVersion, NATIVE_VERSION) > 0 &&
    fs.existsSync(path.join(state.previousDir, "index.html"));

  if (oncekiGecerli) {
    state.activeDir = state.previousDir;
    state.activeVersion = state.previousVersion;
  } else {
    state.activeDir = null;
    state.activeVersion = null;
  }

  state.previousDir = null;
  state.previousVersion = null;
  state.pendingVersion = null;
  state.pendingBootCount = 0;
  state.failedVersions = failed;
  writeOtaState(state);

  activeWebDir = state.activeDir || EMBEDDED_OUT_DIR;
  activeBundleVersion = state.activeVersion || null;

  if (mainWindow && !mainWindow.isDestroyed() && aktifLocalUrl) {
    mainWindow.webContents.session
      .clearCache()
      .catch(() => {})
      .finally(() => {
        if (!mainWindow.isDestroyed()) {
          mainWindow.loadURL(aktifLocalUrl);
        }
      });
  }
}

function aktifWebKlasorunuHazirla() {
  const state = readOtaState();

  // Yeni bir tam .exe kurulduysa eski web paketlerini temizleyip gömülü sürüme dön
  if (
    state.activeVersion &&
    compareSemver(NATIVE_VERSION, state.activeVersion) >= 0
  ) {
    const temiz = {
      activeVersion: null,
      activeDir: null,
      previousVersion: null,
      previousDir: null,
      pendingVersion: null,
      pendingBootCount: 0,
      failedVersions: [],
    };
    writeOtaState(temiz);
    eskiBundleKlasorleriniTemizle(temiz);
    activeWebDir = EMBEDDED_OUT_DIR;
    activeBundleVersion = null;
    return false;
  }

  // Önceki açılışta yeni paket hazır sinyali veremeden kapandıysa otomatik geri al
  if (state.pendingVersion && Number(state.pendingBootCount || 0) >= 1) {
    otaGeriAl(null);
    return false;
  }

  const gecerliAktif =
    state.activeVersion &&
    state.activeDir &&
    compareSemver(state.activeVersion, NATIVE_VERSION) > 0 &&
    fs.existsSync(path.join(state.activeDir, "index.html"));

  if (gecerliAktif) {
    activeWebDir = state.activeDir;
    activeBundleVersion = state.activeVersion;
    if (state.pendingVersion) {
      state.pendingBootCount = Number(state.pendingBootCount || 0) + 1;
      writeOtaState(state);
      return true;
    }
    return false;
  }

  activeWebDir = EMBEDDED_OUT_DIR;
  activeBundleVersion = null;
  return false;
}

function watchdogBaslat(mainWindow) {
  if (watchdogTimer) clearTimeout(watchdogTimer);
  watchdogTimer = setTimeout(() => {
    const state = readOtaState();
    if (state.pendingVersion) {
      otaGeriAl(mainWindow);
    }
  }, 12000);
}

// Sıfır bağımlılıklı, güvenli ZIP çıkarıcı (Zip Slip korumalı)
function zipDosyasiniCikar(zipPath, hedefKlasor) {
  const buf = fs.readFileSync(zipPath);

  let eocdOffset = -1;
  const minOffset = Math.max(0, buf.length - 65557);
  for (let i = buf.length - 22; i >= minOffset; i--) {
    if (buf.readUInt32LE(i) === 0x06054b50) {
      eocdOffset = i;
      break;
    }
  }
  if (eocdOffset === -1) {
    throw new Error("Geçersiz güncelleme paketi (ZIP başlığı bulunamadı).");
  }

  const totalEntries = buf.readUInt16LE(eocdOffset + 10);
  const cdOffset = buf.readUInt32LE(eocdOffset + 16);
  if (totalEntries <= 0 || cdOffset >= buf.length) {
    throw new Error("Güncelleme paketi boş veya bozuk.");
  }

  fs.rmSync(hedefKlasor, { recursive: true, force: true });
  fs.mkdirSync(hedefKlasor, { recursive: true });
  const rootResolved = path.resolve(hedefKlasor);

  let pos = cdOffset;
  for (let i = 0; i < totalEntries; i++) {
    if (pos + 46 > buf.length || buf.readUInt32LE(pos) !== 0x02014b50) {
      throw new Error("Güncelleme paketi dizini bozuk.");
    }

    const compressionMethod = buf.readUInt16LE(pos + 10);
    const compressedSize = buf.readUInt32LE(pos + 20);
    const fileNameLen = buf.readUInt16LE(pos + 28);
    const extraLen = buf.readUInt16LE(pos + 30);
    const commentLen = buf.readUInt16LE(pos + 32);
    const localHeaderOffset = buf.readUInt32LE(pos + 42);

    const rawName = buf
      .toString("utf8", pos + 46, pos + 46 + fileNameLen)
      .replace(/\\/g, "/")
      .replace(/^\/+/, "");

    pos += 46 + fileNameLen + extraLen + commentLen;

    if (!rawName || rawName.includes("..")) continue;

    const outPath = path.resolve(rootResolved, rawName);
    if (!outPath.startsWith(rootResolved + path.sep) && outPath !== rootResolved) {
      throw new Error("Güvenlik ihlali: geçersiz paket dosya yolu.");
    }

    if (rawName.endsWith("/")) {
      fs.mkdirSync(outPath, { recursive: true });
      continue;
    }

    if (
      localHeaderOffset + 30 > buf.length ||
      buf.readUInt32LE(localHeaderOffset) !== 0x04034b50
    ) {
      throw new Error("Güncelleme paketi yerel başlığı bozuk.");
    }

    const lhNameLen = buf.readUInt16LE(localHeaderOffset + 26);
    const lhExtraLen = buf.readUInt16LE(localHeaderOffset + 28);
    const dataStart = localHeaderOffset + 30 + lhNameLen + lhExtraLen;
    const compressedData = buf.subarray(dataStart, dataStart + compressedSize);

    let fileContent;
    if (compressionMethod === 0) {
      fileContent = compressedData;
    } else if (compressionMethod === 8) {
      fileContent = zlib.inflateRawSync(compressedData);
    } else {
      throw new Error(`Desteklenmeyen sıkıştırma yöntemi: ${compressionMethod}`);
    }

    fs.mkdirSync(path.dirname(outPath), { recursive: true });
    fs.writeFileSync(outPath, fileContent);
  }

  if (!fs.existsSync(path.join(rootResolved, "index.html"))) {
    fs.rmSync(rootResolved, { recursive: true, force: true });
    throw new Error("Güncelleme paketinde index.html bulunamadı.");
  }
}

function startLocalServer(port = 45912) {
  return new Promise((resolve) => {
    const server = http.createServer((req, res) => {
      let cleanUrl = (req.url || "/").split("?")[0];
      try {
        cleanUrl = decodeURIComponent(cleanUrl);
      } catch {}

      if (cleanUrl === "/__ns_runtime.json") {
        res.writeHead(200, {
          "Content-Type": "application/json; charset=utf-8",
          "Cache-Control": "no-store",
        });
        res.end(
          JSON.stringify({
            platform: "electron",
            nativeVersion: NATIVE_VERSION,
            activeBundleVersion,
            otaSupported: true,
          })
        );
        return;
      }

      if (cleanUrl === "/") cleanUrl = "/index.html";

      const rootDir = path.resolve(activeWebDir);
      const relUrl = cleanUrl.replace(/^\/+/, "");
      let filePath = path.resolve(rootDir, relUrl);

      if (
        !filePath.startsWith(rootDir + path.sep) ||
        !fs.existsSync(filePath) ||
        fs.statSync(filePath).isDirectory()
      ) {
        filePath = path.join(rootDir, "index.html");
      }

      const ext = path.extname(filePath).toLowerCase();
      const headers = {
        "Content-Type": MIME_TYPES[ext] || "application/octet-stream",
      };
      if (ext === ".html" || ext === ".json") {
        headers["Cache-Control"] = "no-store";
      }

      res.writeHead(200, headers);
      fs.createReadStream(filePath).pipe(res);
    });

    server.on("error", () => {
      resolve(startLocalServer(port + 1));
    });

    server.listen(port, "127.0.0.1", () => {
      resolve(`http://127.0.0.1:${port}`);
    });
  });
}

function arayuzeGuncellemeDurumuGonder(mainWindow, payload) {
  if (!mainWindow || mainWindow.isDestroyed()) return;
  mainWindow.webContents
    .executeJavaScript(
      `window.dispatchEvent(new CustomEvent("ns:update-event", { detail: ${JSON.stringify(
        payload
      )} }));`
    )
    .catch(() => {});
}

function dosyayiYonlendirmeliIndir(
  urlStr,
  hedefYol,
  mainWindow,
  onTamamlandi,
  secenekler = {},
  yonlendirmeSayisi = 0
) {
  if (yonlendirmeSayisi > 10) {
    arayuzeGuncellemeDurumuGonder(mainWindow, {
      type: "error",
      message: "Çok fazla yönlendirme nedeniyle indirme başarısız oldu.",
    });
    return;
  }

  let parsedUrl;
  try {
    const temizUrl =
      yonlendirmeSayisi === 0
        ? String(urlStr || "").trim().replace(/ /g, "%20")
        : String(urlStr || "").trim();
    parsedUrl = new URL(temizUrl);
  } catch {
    arayuzeGuncellemeDurumuGonder(mainWindow, {
      type: "error",
      message: "Geçersiz güncelleme bağlantısı.",
    });
    return;
  }

  const client = parsedUrl.protocol === "http:" ? http : https;
  let bitti = false;
  let aktifStream = null;
  const geciciYol = `${hedefYol}.part`;

  const hataBildir = (mesaj) => {
    if (bitti) return;
    bitti = true;
    try {
      if (aktifStream) aktifStream.destroy();
    } catch {}
    try {
      if (fs.existsSync(geciciYol)) fs.unlinkSync(geciciYol);
    } catch {}
    arayuzeGuncellemeDurumuGonder(mainWindow, {
      type: "error",
      message: mesaj,
    });
  };

  const req = client.get(
    parsedUrl,
    { headers: { "User-Agent": "NurusiyahPanel-Updater" } },
    (res) => {
      if (
        res.statusCode &&
        [301, 302, 303, 307, 308].includes(res.statusCode) &&
        res.headers.location
      ) {
        const yeniUrl = new URL(res.headers.location, parsedUrl).toString();
        bitti = true;
        req.setTimeout(0);
        res.resume();
        dosyayiYonlendirmeliIndir(
          yeniUrl,
          hedefYol,
          mainWindow,
          onTamamlandi,
          secenekler,
          yonlendirmeSayisi + 1
        );
        return;
      }

      if (res.statusCode !== 200) {
        res.resume();
        hataBildir(`Dosya indirilemedi (HTTP ${res.statusCode}).`);
        return;
      }

      const totalBytes = Number(
        res.headers["content-length"] || secenekler.expectedSize || 0
      );
      let downloadedBytes = 0;
      let sonBildirim = 0;
      const hash = secenekler.sha256 ? crypto.createHash("sha256") : null;

      try {
        if (fs.existsSync(geciciYol)) fs.unlinkSync(geciciYol);
        if (fs.existsSync(hedefYol)) fs.unlinkSync(hedefYol);
      } catch {}

      const fileStream = fs.createWriteStream(geciciYol);
      aktifStream = fileStream;

      res.pipe(fileStream);

      res.on("data", (chunk) => {
        downloadedBytes += chunk.length;
        if (hash) hash.update(chunk);
        const simdi = Date.now();
        if (simdi - sonBildirim > 120 || downloadedBytes === totalBytes) {
          sonBildirim = simdi;
          const percent =
            totalBytes > 0
              ? Math.min(99, Math.round((downloadedBytes / totalBytes) * 100))
              : 0;
          arayuzeGuncellemeDurumuGonder(mainWindow, {
            type: "progress",
            percent,
            downloadedBytes,
            totalBytes,
          });
        }
      });

      res.on("aborted", () => {
        hataBildir("İndirme yarıda kesildi. Tekrar deneyin.");
      });

      res.on("error", () => {
        hataBildir("İndirme sırasında bağlantı koptu.");
      });

      fileStream.on("finish", () => {
        fileStream.close(() => {
          if (bitti) return;
          if (totalBytes > 0 && downloadedBytes < totalBytes) {
            hataBildir("Güncelleme dosyası eksik indi. Tekrar deneyin.");
            return;
          }
          if (
            secenekler.expectedSize > 0 &&
            downloadedBytes !== secenekler.expectedSize
          ) {
            hataBildir("Güncelleme dosyası boyutu uyuşmuyor. Tekrar deneyin.");
            return;
          }
          if (hash && secenekler.sha256) {
            const actualSha = hash.digest("hex").toLowerCase();
            if (actualSha !== String(secenekler.sha256).trim().toLowerCase()) {
              hataBildir("Güncelleme güvenlik doğrulaması başarısız (SHA-256).");
              return;
            }
          }
          try {
            if (fs.existsSync(hedefYol)) fs.unlinkSync(hedefYol);
            fs.renameSync(geciciYol, hedefYol);
          } catch {
            hataBildir("İndirilen güncelleme dosyası hazırlanamadı.");
            return;
          }

          bitti = true;
          try {
            onTamamlandi(hedefYol, downloadedBytes, totalBytes);
          } catch (err) {
            try {
              if (fs.existsSync(hedefYol)) fs.unlinkSync(hedefYol);
            } catch {}
            arayuzeGuncellemeDurumuGonder(mainWindow, {
              type: "error",
              message:
                err instanceof Error
                  ? err.message
                  : "Güncelleme paketi hazırlanamadı.",
            });
          }
        });
      });

      fileStream.on("error", () => {
        hataBildir("İndirilen güncelleme dosyası diske yazılamadı.");
      });
    }
  );

  req.setTimeout(30000, () => {
    req.destroy();
    hataBildir("İndirme zaman aşımına uğradı. Tekrar deneyin.");
  });

  req.on("error", () => {
    hataBildir("Sunucuya bağlanılamadı. İnternet bağlantınızı kontrol edin.");
  });
}

async function createWindow() {
  const pendingAcilis = aktifWebKlasorunuHazirla();
  aktifLocalUrl = await startLocalServer();

  const mainWindow = new BrowserWindow({
    width: 1366,
    height: 850,
    minWidth: 1024,
    minHeight: 700,
    show: false,
    title: "Nurusiyah Panel",
    icon: path.join(__dirname, "public", "icon.png"),
    autoHideMenuBar: true,
    webPreferences: {
      nodeIntegration: false,
      contextIsolation: true,
    },
  });

  if (pendingAcilis) {
    watchdogBaslat(mainWindow);
  }

  mainWindow.once("ready-to-show", () => {
    mainWindow.maximize();
    mainWindow.show();
  });

  mainWindow.loadURL(aktifLocalUrl);

  mainWindow.webContents.on("before-input-event", (event, input) => {
    if (input.type === "keyDown" && input.key === "F11") {
      mainWindow.setFullScreen(!mainWindow.isFullScreen());
      event.preventDefault();
    } else if (
      input.type === "keyDown" &&
      input.key === "Escape" &&
      mainWindow.isFullScreen()
    ) {
      mainWindow.setFullScreen(false);
      event.preventDefault();
    }
  });

  mainWindow.webContents.on("console-message", async (_event, _level, message) => {
    if (message === "__NS_TOGGLE_FULLSCREEN__") {
      mainWindow.setFullScreen(!mainWindow.isFullScreen());
      return;
    }

    if (message === "__NS_APP_READY__") {
      if (watchdogTimer) {
        clearTimeout(watchdogTimer);
        watchdogTimer = null;
      }
      const state = readOtaState();
      if (state.pendingVersion) {
        state.pendingVersion = null;
        state.pendingBootCount = 0;
        writeOtaState(state);
        eskiBundleKlasorleriniTemizle(state);
      }
      return;
    }

    // HIZLI GÜNCELLEME (WEB BUNDLE ZIP)
    if (message.startsWith("__NS_BUNDLE_START__")) {
      try {
        const { url, version, sha256, expectedSize } = JSON.parse(
          message.replace("__NS_BUNDLE_START__", "")
        );
        const temizVer = String(version || "latest").replace(/[^0-9a-zA-Z._-]/g, "");
        const zipYol = path.join(
          app.getPath("temp"),
          `nurusiyah-bundle-${temizVer}.zip`
        );
        const hedefKlasor = path.join(getOtaRoot(), temizVer);

        dosyayiYonlendirmeliIndir(
          url,
          zipYol,
          mainWindow,
          (indirilenZip, downloadedBytes, totalBytes) => {
            zipDosyasiniCikar(indirilenZip, hedefKlasor);
            try {
              fs.unlinkSync(indirilenZip);
            } catch {}
            hazirBundleBilgisi = { version: temizVer, dir: hedefKlasor };
            arayuzeGuncellemeDurumuGonder(mainWindow, {
              type: "ready",
              percent: 100,
              downloadedBytes,
              totalBytes,
            });
          },
          { sha256: sha256 || "", expectedSize: Number(expectedSize || 0) }
        );
      } catch {
        arayuzeGuncellemeDurumuGonder(mainWindow, {
          type: "error",
          message: "Hızlı güncelleme başlatılamadı.",
        });
      }
      return;
    }

    if (message === "__NS_BUNDLE_APPLY__") {
      if (
        !hazirBundleBilgisi ||
        !fs.existsSync(path.join(hazirBundleBilgisi.dir, "index.html"))
      ) {
        arayuzeGuncellemeDurumuGonder(mainWindow, {
          type: "error",
          message: "Hazırlanan güncelleme paketi bulunamadı, lütfen tekrar indirin.",
        });
        return;
      }

      const oncekiState = readOtaState();
      const yeniState = {
        activeVersion: hazirBundleBilgisi.version,
        activeDir: hazirBundleBilgisi.dir,
        previousVersion: oncekiState.activeVersion || null,
        previousDir: oncekiState.activeDir || null,
        pendingVersion: hazirBundleBilgisi.version,
        pendingBootCount: 1,
        failedVersions: Array.isArray(oncekiState.failedVersions)
          ? oncekiState.failedVersions.filter(
              (v) => v !== hazirBundleBilgisi.version
            )
          : [],
      };
      writeOtaState(yeniState);

      activeWebDir = hazirBundleBilgisi.dir;
      activeBundleVersion = hazirBundleBilgisi.version;
      hazirBundleBilgisi = null;

      watchdogBaslat(mainWindow);
      mainWindow.webContents.session
        .clearCache()
        .catch(() => {})
        .finally(() => {
          if (!mainWindow.isDestroyed() && aktifLocalUrl) {
            mainWindow.loadURL(aktifLocalUrl);
          }
        });
      return;
    }

    // TAM KURULUM (.EXE)
    if (message.startsWith("__NS_UPDATE_START__")) {
      try {
        const { url, version } = JSON.parse(
          message.replace("__NS_UPDATE_START__", "")
        );
        const temizVer = String(version || "latest").replace(/[^0-9a-zA-Z._-]/g, "");
        const hedefYol = path.join(
          app.getPath("temp"),
          `NurusiyahPanel-Setup-${temizVer}.exe`
        );
        dosyayiYonlendirmeliIndir(
          url,
          hedefYol,
          mainWindow,
          (indirilenExe, downloadedBytes, totalBytes) => {
            indirilenGuncellemeYolu = indirilenExe;
            arayuzeGuncellemeDurumuGonder(mainWindow, {
              type: "ready",
              percent: 100,
              downloadedBytes,
              totalBytes,
            });
          }
        );
      } catch {
        arayuzeGuncellemeDurumuGonder(mainWindow, {
          type: "error",
          message: "Güncelleme başlatılamadı.",
        });
      }
      return;
    }

    if (message === "__NS_UPDATE_INSTALL__") {
      if (!indirilenGuncellemeYolu || !fs.existsSync(indirilenGuncellemeYolu)) {
        arayuzeGuncellemeDurumuGonder(mainWindow, {
          type: "error",
          message: "Kurulum dosyası bulunamadı, lütfen tekrar indirin.",
        });
        return;
      }
      try {
        const child = spawn(indirilenGuncellemeYolu, [], {
          detached: true,
          stdio: "ignore",
        });
        child.unref();
        setTimeout(() => app.quit(), 350);
      } catch {
        arayuzeGuncellemeDurumuGonder(mainWindow, {
          type: "error",
          message: "Kurulum dosyası başlatılamadı.",
        });
      }
      return;
    }

    if (message === "__NS_PRINT_PDF__") {
      try {
        const printData = await mainWindow.webContents.executeJavaScript(`
          (() => {
            const root = document.getElementById("ns-print-root");
            const styleEl = document.getElementById("ns-print-style");
            const titleEl = root ? root.querySelector(".doc-title") : null;
            return {
              html: root ? root.innerHTML : "",
              css: styleEl ? styleEl.textContent : "",
              title: titleEl ? titleEl.textContent.trim() : "Nurusiyah_Liste"
            };
          })()
        `);

        if (!printData || !printData.html) return;

        const safeName = (printData.title || "Nurusiyah_Liste")
          .replace(/[^a-zA-Z0-9ğüşıöçĞÜŞİÖÇ\s_-]/g, "")
          .replace(/\s+/g, "_");

        const saveRes = await dialog.showSaveDialog(mainWindow, {
          title: "PDF Olarak Kaydet",
          defaultPath: path.join(app.getPath("desktop"), `${safeName}.pdf`),
          filters: [{ name: "PDF Dosyası", extensions: ["pdf"] }],
        });

        if (saveRes.canceled || !saveRes.filePath) return;

        const pdfWin = new BrowserWindow({
          show: false,
          webPreferences: { offscreen: true },
        });

        const fullHtml = `
          <!DOCTYPE html>
          <html lang="tr">
          <head>
            <meta charset="UTF-8" />
            <style>
              html, body {
                margin: 0 !important;
                padding: 0 !important;
                background: #ffffff !important;
                color: #141416 !important;
                color-scheme: light !important;
              }
              #ns-print-root {
                display: block !important;
                position: static !important;
                width: 100% !important;
                background: #ffffff !important;
                color: #141416 !important;
              }
              ${printData.css || ""}
            </style>
          </head>
          <body>
            <div id="ns-print-root">${printData.html}</div>
          </body>
          </html>
        `;

        await pdfWin.loadURL(
          `data:text/html;charset=utf-8,${encodeURIComponent(fullHtml)}`
        );

        const pdfBuffer = await pdfWin.webContents.printToPDF({
          pageSize: "A4",
          printBackground: true,
          margins: {
            top: 0.45,
            bottom: 0.45,
            left: 0.45,
            right: 0.45,
          },
        });

        fs.writeFileSync(saveRes.filePath, pdfBuffer);
        pdfWin.destroy();
      } catch (err) {
        console.error("PDF üretim hatası:", err);
      }
    }
  });

  mainWindow.webContents.setWindowOpenHandler(({ url }) => {
    if (
      url.startsWith("http://127.0.0.1") ||
      url.startsWith("about:") ||
      url.startsWith("blob:")
    ) {
      return { action: "allow" };
    }
    shell.openExternal(url);
    return { action: "deny" };
  });
}

app.whenReady().then(createWindow);

app.on("window-all-closed", () => {
  if (process.platform !== "darwin") app.quit();
});