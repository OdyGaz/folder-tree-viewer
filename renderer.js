// renderer.js
const selectFolderBtn = document.getElementById('select-folder-btn');
const copyTreeBtn = document.getElementById('copy-tree-btn');
const exportPngBtn = document.getElementById('export-png-btn');
const selectedFolderPathEl = document.getElementById('selected-folder-path');
const folderTreeOutputEl = document.getElementById('folder-tree-output');
const statusMessageEl = document.getElementById('status-message');

// Στοιχεία ρυθμίσεων
const optIgnoreCommon = document.getElementById('opt-ignore-common');
const optOnlyFolders = document.getElementById('opt-only-folders');
const optMaxDepth = document.getElementById('opt-max-depth');

let currentSelectedPath = null; // Αποθήκευση της διαδρομής για εύκολη ανανέωση

function displayStatus(message, type = 'info', duration = 3000) {
    statusMessageEl.textContent = message;
    statusMessageEl.className = `status-message ${type}`;
    statusMessageEl.style.display = 'block';
    if (duration > 0) {
        setTimeout(() => {
            statusMessageEl.style.display = 'none';
            statusMessageEl.textContent = '';
            statusMessageEl.className = 'status-message';
        }, duration);
    }
}

// Συνάρτηση που μαζεύει τις επιλογές από το UI
function getOptions() {
    const maxDepthVal = parseInt(optMaxDepth.value, 10);
    return {
        ignoreCommon: optIgnoreCommon.checked,
        onlyFolders: optOnlyFolders.checked,
        maxDepth: isNaN(maxDepthVal) ? null : maxDepthVal
    };
}

// Δημιουργία και εμφάνιση του δέντρου
async function updateTree() {
    if (!currentSelectedPath) return;

    try {
        folderTreeOutputEl.textContent = 'Φόρτωση δομής (ασύγχρονα)...';
        copyTreeBtn.disabled = true;
        exportPngBtn.disabled = true;

        const options = getOptions();
        const treeString = await window.electronAPI.getDirectoryTree(currentSelectedPath, options);
        folderTreeOutputEl.textContent = treeString;

        if (treeString && !treeString.startsWith("Error")) {
            copyTreeBtn.disabled = false;
            exportPngBtn.disabled = false;
            displayStatus('Η δομή του φακέλου ενημερώθηκε.', 'success');
        } else if (treeString.startsWith("Error")) {
            displayStatus(treeString, 'error', 5000);
        }
    } catch (error) {
        console.error("Error updating tree:", error);
        folderTreeOutputEl.textContent = `Error: ${error.message}`;
        displayStatus(`Σφάλμα: ${error.message}`, 'error', 5000);
    }
}

// Event listener για την επιλογή φακέλου
selectFolderBtn.addEventListener('click', async () => {
    try {
        const folderPath = await window.electronAPI.openDirectory();
        if (folderPath) {
            currentSelectedPath = folderPath;
            selectedFolderPathEl.textContent = `Επιλεγμένος Φάκελος: ${folderPath}`;
            await updateTree();
        } else {
            displayStatus('Η επιλογή φακέλου ακυρώθηκε.', 'info');
        }
    } catch (error) {
        console.error("Error selecting folder:", error);
        displayStatus(`Σφάλμα: ${error.message}`, 'error', 5000);
    }
});

// Event listeners για αυτόματη ενημέρωση του δέντρου όταν αλλάζουν οι ρυθμίσεις
optIgnoreCommon.addEventListener('change', updateTree);
optOnlyFolders.addEventListener('change', updateTree);
optMaxDepth.addEventListener('input', updateTree);

// Αντιγραφή στο Clipboard
copyTreeBtn.addEventListener('click', async () => {
    const treeText = folderTreeOutputEl.textContent;
    if (treeText) {
        try {
            await window.electronAPI.copyToClipboard(treeText);
            displayStatus('Το δέντρο αντιγράφηκε στο πρόχειρο!', 'success');
        } catch (err) {
            console.error('Failed to copy text: ', err);
            displayStatus('Αποτυχία αντιγραφής στο πρόχειρο.', 'error');
        }
    }
});

// Εξαγωγή σε PNG
exportPngBtn.addEventListener('click', async () => {
    if (!folderTreeOutputEl.textContent || folderTreeOutputEl.textContent.startsWith('Φόρτωση')) {
        displayStatus('Δεν υπάρχει δομή για εξαγωγή.', 'error');
        return;
    }

    displayStatus('Γίνεται εξαγωγή PNG...', 'info', 0);

    const originalOverflow = folderTreeOutputEl.style.overflow;
    const originalHeight = folderTreeOutputEl.style.height;
    const originalWidth = folderTreeOutputEl.style.width;

    folderTreeOutputEl.style.overflow = 'visible'; 
    folderTreeOutputEl.style.height = 'auto';
    folderTreeOutputEl.style.width = 'auto'; 

    try {
        const canvas = await html2canvas(folderTreeOutputEl, {
            backgroundColor: getComputedStyle(folderTreeOutputEl).backgroundColor,
            scale: 2, 
            useCORS: true
        });
        
        folderTreeOutputEl.style.overflow = originalOverflow;
        folderTreeOutputEl.style.height = originalHeight;
        folderTreeOutputEl.style.width = originalWidth;

        const dataURL = canvas.toDataURL('image/png');
        const result = await window.electronAPI.savePNG(dataURL);

        if (result.success) {
            displayStatus(`Το PNG αποθηκεύτηκε στο: ${result.path}`, 'success', 5000);
        } else {
            displayStatus(result.message || 'Αποτυχία αποθήκευσης PNG.', 'error', 5000);
        }
    } catch (error) {
        console.error('Failed to export PNG:', error);
        displayStatus(`Σφάλμα εξαγωγής PNG: ${error.message}`, 'error', 5000);
        
        folderTreeOutputEl.style.overflow = originalOverflow;
        folderTreeOutputEl.style.height = originalHeight;
        folderTreeOutputEl.style.width = originalWidth;
    }
});