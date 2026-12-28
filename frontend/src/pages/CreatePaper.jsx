import { useState } from 'react';
import { BrowserProvider, Contract, isAddress } from 'ethers';
import { Eye, FileText, ShieldCheck } from 'lucide-react';
import { uploadPaper } from '../services/paper';
import './CreatePaper.css';

const CONTRACT_ADDRESS = import.meta.env.VITE_EXAM_PAPER_ADDRESS;
const ABI = ['function submitPaper(bytes32, string)', 'function examiners(address) view returns (bool)'];

function CreatePaper({ account }) {

    const [preview, setPreview] = useState(null);
    const [error, setError] = useState('');
    const [success, setSuccess] = useState('');
    const [busy, setBusy] = useState(false);

    async function sha256(buffer) {
        const digest = await crypto.subtle.digest('SHA-256', buffer);
        return Array.from(new Uint8Array(digest))
            .map(byte => byte.toString(16).padStart(2, '0'))
            .join('');
    }

    async function submitPaper(event) {
        event.preventDefault();

        const formElement = event.currentTarget.closest('form');
        const form = new FormData(formElement);
        const paper = form.get('paper');

        if (!(paper instanceof File) || paper.size === 0) {
            setError('Select a PDF question paper to submit.');
            return;
        }

        setBusy(true);
        setError('');
        setSuccess('');

        try {
            if (!window.ethereum) {
                throw new Error('MetaMask is not installed');
            }
            if (!isAddress(CONTRACT_ADDRESS || '')) {
                throw new Error('Invalid contract address');
            }

            const uploaded = await uploadPaper(paper);
            const fileBytes = await paper.arrayBuffer();
            const browserHash = await sha256(fileBytes);

            if (browserHash !== uploaded.hash) {
                throw new Error('Uploaded file hash does not match the encrypted record');
            }

            const provider = new BrowserProvider(window.ethereum);
            const signer = await provider.getSigner();
            const signerAddress = await signer.getAddress();

            if (signerAddress.toLowerCase() !== account.toLowerCase()) {
                throw new Error('Wallet changed. Please reconnect.');
            }

            const contract = new Contract(CONTRACT_ADDRESS, ABI, signer);
            if (!await contract.examiners(signerAddress)) {
                throw new Error('Only authorized examiners can submit papers');
            }

            const paperHash = '0x' + browserHash;
            const storageReference = `local-backend:${uploaded.paperId}`;
            const transaction = await contract.submitPaper(paperHash, storageReference);
            const receipt = await transaction.wait();

            if (!receipt || receipt.status !== 1) {
                throw new Error('Transaction failed');
            }

            setSuccess(`Paper submitted successfully. Transaction: ${receipt.hash}`);
        } catch (err) {
            setError(err.reason || err.shortMessage || err.message);
        } finally {
            setBusy(false);
        }
    }

    function previewPaper(event) {

        event.preventDefault();

        const form = new FormData(event.currentTarget);

        const paper = {
            subjectName: form.get('subjectName').trim(),
            subjectCode: form.get('subjectCode').trim(),
            examType: form.get('examType'),
            semester: form.get('semester'),
            maxMarks: Number(form.get('maxMarks')),
            duration: Number(form.get('duration')),
            questions: form.get('questions').trim()
        };

        if (
            !paper.subjectName ||
            !paper.subjectCode ||
            !paper.questions
        ) {
            setError('Please complete all required fields.');
            setPreview(null);
            return;
        }

        setError('');
        setPreview(paper);
    }

    function handleChange() {
        setPreview(null);
        setError('');
    }

    return (
        <section className="create-paper">

            <div className="editor-heading">

                <h1>Create Question Paper</h1>

                <p>
                    Enter examination details and prepare
                    your question paper.
                </p>

            </div>

            <div className="security-notice">

                <ShieldCheck size={22} />

                <span>
                    This draft is temporary.
                    Leaving this page or refreshing will
                    discard your unsaved questions.
                    Secure submission is not enabled yet.
                </span>

            </div>

            <form
                className="paper-form"
                onSubmit={previewPaper}
                onChange={handleChange}
            >

                <h2>
                    <FileText size={22} />
                    Examination Details
                </h2>

                <div className="paper-fields">

                    <label>
                        Subject Name

                        <input
                            type="text"
                            name="subjectName"
                            placeholder="Enter subject name"
                            required
                        />
                    </label>

                    <label>
                        Subject Code

                        <input
                            type="text"
                            name="subjectCode"
                            placeholder="Enter subject code"
                            required
                        />
                    </label>

                    <label>
                        Examination Type

                        <select
                            name="examType"
                            defaultValue=""
                            required
                        >
                            <option value="" disabled>
                                Select exam type
                            </option>

                            <option>
                                Mid Examination
                            </option>

                            <option>
                                Semester Examination
                            </option>

                            <option>
                                Supplementary Examination
                            </option>
                        </select>
                    </label>

                    <label>
                        Semester

                        <input
                            type="number"
                            name="semester"
                            min="1"
                            max="8"
                            placeholder="Enter semester"
                            required
                        />
                    </label>

                    <label>
                        Maximum Marks

                        <input
                            type="number"
                            name="maxMarks"
                            min="1"
                            placeholder="Enter maximum marks"
                            required
                        />
                    </label>

                    <label>
                        Duration (Minutes)

                        <input
                            type="number"
                            name="duration"
                            min="1"
                            placeholder="Example: 180"
                            required
                        />
                    </label>

                </div>

                <div className="question-editor">

                    <h2>Question Paper Content</h2>

                    <p>
                        Write sections, instructions,
                        questions and marks below.
                    </p>

                    <textarea
                        name="questions"
                        rows="16"
                        placeholder={
                            'SECTION A\n\n' +
                            'Answer all questions.\n\n' +
                            '1. Enter your question here...\n\n' +
                            'SECTION B\n\n'
                        }
                        required
                    />

                </div>

                <div className="question-editor">
                    <h2>PDF Upload</h2>
                    <p>
                        Upload the final PDF. The local backend
                        will encrypt and store it before the
                        blockchain submission transaction.
                    </p>
                    <input
                        type="file"
                        name="paper"
                        accept="application/pdf"
                        required
                    />
                </div>

                {error && (
                    <p className="editor-error" role="alert">
                        {error}
                    </p>
                )}

                {success && (
                    <p className="editor-success" role="status">
                        {success}
                    </p>
                )}

                <div className="editor-actions">

                    <button
                        type="submit"
                        className="preview-button"
                    >
                        <Eye size={18} />
                        Preview Paper
                    </button>

                    <button
                        type="button"
                        className="preview-button"
                        onClick={submitPaper}
                        disabled={busy}
                    >
                        <ShieldCheck size={18} />
                        {busy ? 'Submitting...' : 'Encrypt & Submit On-chain'}
                    </button>

                </div>

            </form>

            {preview && (

                <section className="paper-preview">

                    <div className="preview-label">
                        QUESTION PAPER PREVIEW
                    </div>

                    <header className="preview-header">

                        <h2>{preview.examType}</h2>

                        <h3>{preview.subjectName}</h3>

                        <p>
                            Subject Code: {preview.subjectCode}
                        </p>

                        <p>
                            Semester: {preview.semester}
                        </p>

                    </header>

                    <div className="preview-details">

                        <strong>
                            Duration: {preview.duration} Minutes
                        </strong>

                        <strong>
                            Max Marks: {preview.maxMarks}
                        </strong>

                    </div>

                    <div className="preview-questions">
                        {preview.questions}
                    </div>

                    <div className="preview-footer">
                        — End of Question Paper —
                    </div>

                </section>

            )}

        </section>
    );
}

export default CreatePaper;