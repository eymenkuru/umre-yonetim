const { app, BrowserWindow, shell, dialog } = require("electron");
const { spawn } = require("child_process");
const path = require("path");
const http = require("http");
const https = require("https");
const fs = require("fs");

const OUT_DIR = path.join(__dirname, "out");
let indirilenGuncellemeYolu = null;

const MIME_TYPES = {
  ".html": "text/html; charset=utf-8",
  ".js": "application/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".svg": "image/svg+xml",
  ".ico": "image/x-icon",
  ".woff": "font/woff",
  ".woff2": "font/woff2",
};

function startLocalServer(port = 45912) {
  return new Promise((resolve) => {
    const server = http.createServer((req, res) => {
      let cleanUrl = (req.url || "/").split("?")[0];
      if (cleanUrl === "/") cleanUrl = "/index.html";

      let filePath = path.join(OUT_DIR, cleanUrl);
      if (!fs.existsSync(filePath) || fs.statSync(filePath).isDirectory()) {
        filePath = path.join(OUT_DIR, "index.html");
      }

      const ext = path.extname(filePath).toLowerCase();
      res.writeHead(200, {
        "Content-Type": MIME_TYPES[ext] || "application/octet-stream",
      });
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
          yonlendirmeSayisi + 1
        );
        return;
      }

      if (res.statusCode !== 200) {
        res.resume();
        hataBildir(`Dosya indirilemedi (HTTP ${res.statusCode}).`);
        return;
      }

      const totalBytes = Number(res.headers["content-length"] || 0);
      let downloadedBytes = 0;
      let sonBildirim = 0;

      try {
        if (fs.existsSync(geciciYol)) fs.unlinkSync(geciciYol);
        if (fs.existsSync(hedefYol)) fs.unlinkSync(hedefYol);
      } catch {}

      const fileStream = fs.createWriteStream(geciciYol);
      aktifStream = fileStream;

      res.pipe(fileStream);

      res.on("data", (chunk) => {
        downloadedBytes += chunk.length;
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
            hataBildir("Kurulum dosyası eksik indi. Tekrar deneyin.");
            return;
          }
          try {
            if (fs.existsSync(hedefYol)) fs.unlinkSync(hedefYol);
            fs.renameSync(geciciYol, hedefYol);
          } catch {
            hataBildir("İndirilen kurulum dosyası hazırlanamadı.");
            return;
          }
          bitti = true;
          indirilenGuncellemeYolu = hedefYol;
          arayuzeGuncellemeDurumuGonder(mainWindow, {
            type: "ready",
            percent: 100,
            downloadedBytes,
            totalBytes,
          });
        });
      });

      fileStream.on("error", () => {
        hataBildir("İndirilen kurulum dosyası diske yazılamadı.");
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
  const localUrl = await startLocalServer();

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

  mainWindow.once("ready-to-show", () => {
    mainWindow.maximize();
    mainWindow.show();
  });

  mainWindow.loadURL(localUrl);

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
        dosyayiYonlendirmeliIndir(url, hedefYol, mainWindow);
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