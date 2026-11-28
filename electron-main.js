const { app, BrowserWindow, shell, dialog } = require("electron");
const { autoUpdater } = require("electron-updater");
const path = require("path");
const http = require("http");
const fs = require("fs");

const OUT_DIR = path.join(__dirname, "out");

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

async function createWindow() {
  const localUrl = await startLocalServer();

  const mainWindow = new BrowserWindow({
    width: 1366,
    height: 850,
    minWidth: 1024,
    minHeight: 700,
    title: "Nurusiyah Panel",
    icon: path.join(__dirname, "public", "icon.png"),
    autoHideMenuBar: true,
    webPreferences: {
      nodeIntegration: false,
      contextIsolation: true,
    },
  });

  mainWindow.loadURL(localUrl);

  // F11 veya ESC ile Tam Ekran açma / kapatma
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

  // Arayüzdeki "Tam Ekran Modu" ve "PDF Yazdır" isteklerini yakala
  mainWindow.webContents.on("console-message", async (_event, _level, message) => {
    if (message === "__NS_TOGGLE_FULLSCREEN__") {
      mainWindow.setFullScreen(!mainWindow.isFullScreen());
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

  // İç bağlantılara ve yazdırma/indirme pencerelerine izin ver, harici linkleri tarayıcıda aç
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

  if (app.isPackaged) {
    autoUpdater.autoDownload = true;
    autoUpdater.autoInstallOnAppQuit = true;
    autoUpdater.checkForUpdatesAndNotify();

    autoUpdater.on("update-downloaded", (info) => {
      dialog
        .showMessageBox(mainWindow, {
          type: "info",
          title: "Güncelleme Hazır",
          message: `Nurusiyah Panel v${info.version} indirildi ve kuruluma hazır.`,
          detail:
            "Uygulamayı şimdi yeniden başlatarak yeni sürüme geçmek ister misiniz?",
          buttons: ["Şimdi Yeniden Başlat ve Güncelle", "Daha Sonra"],
          defaultId: 0,
        })
        .then((result) => {
          if (result.response === 0) {
            autoUpdater.quitAndInstall(false, true);
          }
        });
    });
  }
}

app.whenReady().then(createWindow);

app.on("window-all-closed", () => {
  if (process.platform !== "darwin") app.quit();
});

 