// main.js
const { app, BrowserWindow, ipcMain, dialog } = require('electron');
const fs = require('fs');
const path = require('path');

function createWindow() {
    const win = new BrowserWindow({
        width: 1100, 
        height: 800,
        webPreferences: {
            preload: path.join(__dirname, 'preload.js'),
            contextIsolation: true,
            nodeIntegration: false
        }
    });

    win.loadFile('index.html');
}

app.whenReady().then(() => {
    createWindow();

    app.on('activate', () => {
        if (BrowserWindow.getAllWindows().length === 0) {
            createWindow();
        }
    });
});

app.on('window-all-closed', () => {
    if (process.platform !== 'darwin') {
        app.quit();
    }
});

// Άνοιγμα διαλόγου επιλογής φακέλου
ipcMain.handle('dialog:openDirectory', async () => {
    const { canceled, filePaths } = await dialog.showOpenDialog({
        properties: ['openDirectory']
    });
    if (canceled || filePaths.length === 0) {
        return null;
    }
    return filePaths[0];
});

// Ασύγχρονη δημιουργία δέντρου
ipcMain.handle('fs:getDirectoryTree', async (event, { dirPath, options }) => {
    if (!dirPath) return '';
    try {
        const rootFolderName = path.basename(dirPath);
        let tree = `${rootFolderName}/\n`;
        tree += await generateTreeAsync(dirPath, '', options, 1);
        return tree;
    } catch (error) {
        console.error("Error generating tree:", error);
        return `Error reading directory: ${error.message}`;
    }
});

async function generateTreeAsync(currentPath, prefix, options, currentDepth = 1) {
    // Έλεγχος ορίου βάθους
    if (options.maxDepth && currentDepth > options.maxDepth) {
        return '';
    }

    let treeString = '';
    try {
        const items = await fs.promises.readdir(currentPath);
        const filteredItems = [];

        // Λίστα φακέλων προς παράλειψη
        const ignoreSet = new Set(['node_modules', '.git', 'dist', '.DS_Store', 'Thumbs.db']);

        for (const item of items) {
            // Αν είναι ενεργοποιημένο το φίλτρο παράλειψης κοινών φακέλων
            if (options.ignoreCommon && ignoreSet.has(item)) {
                continue;
            }

            const itemPath = path.join(currentPath, item);
            try {
                const stats = await fs.promises.lstat(itemPath); // lstat για να αποφύγουμε προβλήματα με symlinks
                const isDirectory = stats.isDirectory();

                // Αν θέλουμε μόνο φακέλους και το στοιχείο είναι αρχείο, το προσπερνάμε
                if (options.onlyFolders && !isDirectory) {
                    continue;
                }

                filteredItems.push({ item, isDirectory });
            } catch (e) {
                // Προσπέραση αρχείων χωρίς δικαιώματα πρόσβασης
            }
        }

        // Ταξινόμηση: Φάκελοι πρώτα, μετά αρχεία αλφαβητικά
        filteredItems.sort((a, b) => {
            if (a.isDirectory && !b.isDirectory) return -1;
            if (!a.isDirectory && b.isDirectory) return 1;
            return a.item.localeCompare(b.item);
        });

        for (let i = 0; i < filteredItems.length; i++) {
            const { item, isDirectory } = filteredItems[i];
            const isLast = i === filteredItems.length - 1;
            const connector = isLast ? '└── ' : '├── ';

            treeString += `${prefix}${connector}${item}\n`;

            if (isDirectory) {
                const itemPath = path.join(currentPath, item);
                const newPrefix = prefix + (isLast ? '    ' : '│   ');
                treeString += await generateTreeAsync(itemPath, newPrefix, options, currentDepth + 1);
            }
        }
    } catch (readDirError) {
        return `${prefix}└── [ error reading directory ]\n`;
    }
    return treeString;
}

// Αποθήκευση εικόνας PNG
ipcMain.handle('dialog:savePNG', async (event, dataURL) => {
    const { canceled, filePath } = await dialog.showSaveDialog({
        title: 'Αποθήκευση Δέντρου ως PNG',
        defaultPath: 'folder-tree.png',
        filters: [{ name: 'PNG Images', extensions: ['png'] }]
    });

    if (canceled || !filePath) {
        return { success: false, message: 'Η αποθήκευση ακυρώθηκε.' };
    }

    try {
        const base64Data = dataURL.replace(/^data:image\/png;base64,/, "");
        await fs.promises.writeFile(filePath, base64Data, 'base64');
        return { success: true, path: filePath };
    } catch (error) {
        console.error('Failed to save PNG:', error);
        return { success: false, message: `Σφάλμα αποθήκευσης: ${error.message}` };
    }
});