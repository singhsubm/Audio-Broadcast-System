const { app, BrowserWindow, ipcMain, desktopCapturer } = require('electron');

app.commandLine.appendSwitch("enable-usermedia-screen-capturing");
app.commandLine.appendSwitch("allow-http-screen-capture");

function createWindow() {
    const win = new BrowserWindow({
        width: 800,
        height: 600,
        webPreferences: {
            nodeIntegration: true,
            contextIsolation: false // Security disable for development
        }
    });

    win.loadFile('index.html');
    // win.webContents.openDevTools(); // Debugging ke liye open rakho
}

// Ye naya code hai: Screen Sources fetch karne ke liye handler
ipcMain.handle('get-sources', async () => {
    // Windows aur Screens dono scan karo
    const sources = await desktopCapturer.getSources({ types: ['window', 'screen'] });
    return sources;
});

app.whenReady().then(createWindow);
