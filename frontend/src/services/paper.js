const UPLOAD_URL =
    import.meta.env.VITE_PAPER_UPLOAD_URL;

const DATABASE_NAME = 'exam-secure-papers';
const STORE_NAME = 'pdf-files';

function openPaperDatabase() {
    return new Promise((resolve, reject) => {
        const request = indexedDB.open(DATABASE_NAME, 1);

        request.onupgradeneeded = () => {
            if (!request.result.objectStoreNames.contains(STORE_NAME)) {
                request.result.createObjectStore(STORE_NAME);
            }
        };

        request.onsuccess = () => resolve(request.result);
        request.onerror = () =>
            reject(request.error || new Error('Unable to open paper storage'));
    });
}

async function storePaper(file, paperId, downloadUrl) {
    const database = await openPaperDatabase();

    await new Promise((resolve, reject) => {
        const transaction = database.transaction(STORE_NAME, 'readwrite');
        const store = transaction.objectStore(STORE_NAME);

        store.put({
            file,
            downloadUrl: downloadUrl || null
        }, paperId);

        transaction.oncomplete = () => resolve();
        transaction.onerror = () =>
            reject(
                transaction.error ||
                new Error('Unable to store the submitted PDF')
            );
    });

    database.close();
}

async function readStoredPaper(paperId) {
    const database = await openPaperDatabase();

    const record = await new Promise((resolve, reject) => {
        const transaction = database.transaction(STORE_NAME, 'readonly');
        const request = transaction.objectStore(STORE_NAME).get(paperId);

        request.onsuccess = () => resolve(request.result || null);
        request.onerror = () =>
            reject(
                request.error ||
                new Error('Unable to read the submitted PDF')
            );
    });

    database.close();
    return record;
}

async function sha256(file) {
    const digest = await crypto.subtle.digest(
        'SHA-256',
        await file.arrayBuffer()
    );

    return Array.from(new Uint8Array(digest))
        .map(byte => byte.toString(16).padStart(2, '0'))
        .join('');
}

export async function uploadPaper(file) {
    const hash = await sha256(file);
    let paperId;
    let downloadUrl = null;

    if (UPLOAD_URL) {
        const formData = new FormData();
        formData.append('paper', file);

        const response = await fetch(UPLOAD_URL, {
            method: 'POST',
            body: formData
        });

        if (!response.ok) {
            throw new Error(
                `Paper upload failed (${response.status})`
            );
        }

        const uploaded = await response.json();
        paperId = uploaded.paperId;
        downloadUrl = uploaded.downloadUrl || uploaded.url || null;

        if (paperId) {
            await storePaper(file, paperId, downloadUrl);
        }
    } else {
        paperId = crypto.randomUUID();
        await storePaper(file, paperId, null);
    }

    return {
        paperId,
        hash,
        downloadUrl
    };
}

export async function getPaperFile(storageReference) {
    if (!storageReference) {
        throw new Error('No PDF storage reference is available');
    }

    let paperId = storageReference;

    if (storageReference.startsWith('local-backend:')) {
        paperId = storageReference.slice('local-backend:'.length);
    }

    const record = await readStoredPaper(paperId);

    if (record?.file instanceof Blob) {
        return {
            blob: record.file,
            name: record.file.name || `exam-paper-${paperId}.pdf`
        };
    }

    if (record?.downloadUrl) {
        const response = await fetch(record.downloadUrl);

        if (!response.ok) {
            throw new Error(
                `Unable to download the exam paper (${response.status})`
            );
        }

        const blob = await response.blob();

        return {
            blob,
            name: `exam-paper-${paperId}.pdf`
        };
    }

    throw new Error(
        'The submitted PDF is not available in this browser. Submit the paper again or configure the paper upload backend.'
    );
}