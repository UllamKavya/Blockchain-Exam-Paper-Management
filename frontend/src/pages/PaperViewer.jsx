import { useEffect, useRef, useState } from 'react';
import { Download, Printer, X } from 'lucide-react';
import { getPaperFile } from '../services/paper';
import './PaperViewer.css';

function PaperViewer({ paper, onClose }) {
    const iframeRef = useRef(null);
    const [url, setUrl] = useState('');
    const [fileName, setFileName] = useState('');
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');

    useEffect(() => {
        let active = true;
        let objectUrl = '';

        getPaperFile(paper.storageReference)
            .then(({ blob, name }) => {
                if (!active) return;

                objectUrl = URL.createObjectURL(blob);
                setUrl(objectUrl);
                setFileName(name);
                setError('');
            })
            .catch(err => {
                if (active) {
                    setError(err.message);
                }
            })
            .finally(() => {
                if (active) {
                    setLoading(false);
                }
            });

        return () => {
            active = false;
            if (objectUrl) URL.revokeObjectURL(objectUrl);
        };
    }, [paper.storageReference]);

    function printPaper() {
        if (iframeRef.current?.contentWindow) {
            iframeRef.current.contentWindow.focus();
            iframeRef.current.contentWindow.print();
        }
    }

    function downloadPaper() {
        if (!url) return;

        const link = document.createElement('a');
        link.href = url;
        link.download = fileName;
        link.click();
    }

    return (
        <div className="paper-viewer-backdrop" role="dialog" aria-modal="true">
            <div className="paper-viewer">
                <div className="paper-viewer-header">
                    <h2>Paper #{paper.id} - Version {paper.version}</h2>
                    <button type="button" className="paper-viewer-close" onClick={onClose}>
                        <X size={20} />
                    </button>
                </div>

                {loading && <p className="paper-viewer-message">Loading PDF...</p>}

                {error && <p className="paper-viewer-error" role="alert">{error}</p>}

                {!loading && !error && (
                    <>
                        <iframe
                            ref={iframeRef}
                            className="paper-viewer-frame"
                            src={url}
                            title={`Exam Paper ${paper.id}`}
                        />
                        <div className="paper-viewer-actions">
                            <button type="button" onClick={downloadPaper}>
                                <Download size={17} />
                                Download
                            </button>
                            <button type="button" onClick={printPaper}>
                                <Printer size={17} />
                                Print
                            </button>
                        </div>
                    </>
                )}
            </div>
        </div>
    );
}

export default PaperViewer;
