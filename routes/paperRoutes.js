
const express = require("express");
const router = express.Router();

const upload = require("../middleware/upload");

const {
    encryptPaper,
    decryptPaper
} = require("../services/encryption");

const Paper = require("../models/Paper");
const { contract } = require("../services/blockchain");

const {
    authMiddleware,
    adminMiddleware
} = require("../middleware/authMiddleware");

const fs = require("fs").promises;
const path = require("path");
const { randomUUID } = require("crypto");


// Helper: Validate MongoDB ObjectId
const isValidObjectId = (id) => {
    return /^[0-9a-fA-F]{24}$/.test(id);
};


// Helper: Find paper using MongoDB ID
const findPaper = async (id, res) => {

    if (!isValidObjectId(id)) {
        res.status(400).json({
            message: "Invalid MongoDB Paper ID"
        });
        return null;
    }

    const paper = await Paper.findById(id);

    if (!paper) {
        res.status(404).json({
            message: "Paper not found"
        });
        return null;
    }

    return paper;
};


// 1. Test API
router.get("/", (req, res) => {

    res.status(200).json({
        message: "Paper API is working successfully"
    });

});


// 2. Verify Test API
router.get("/verify-test", (req, res) => {

    res.status(200).json({
        message: "Verify test API working"
    });

});


// 3. Upload, Encrypt, Store and Register on Blockchain
router.post("/upload", upload.single("paper"), async (req, res) => {

    let encryptedFilePath;
    let newPaper;

    try {

        if (!req.file) {
            return res.status(400).json({
                message: "Please upload a PDF file"
            });
        }

        const encrypted = encryptPaper(req.file.buffer);

        const encryptedDir = path.join(
            __dirname,
            "..",
            "storage",
            "encrypted"
        );

        await fs.mkdir(encryptedDir, { recursive: true });

        const fileName = randomUUID() + ".enc";

        encryptedFilePath = path.join(
            encryptedDir,
            fileName
        );

        await fs.writeFile(
            encryptedFilePath,
            encrypted.encryptedData
        );

        newPaper = new Paper({

            originalName: req.file.originalname,
            encryption: "AES-256-GCM",
            hash: encrypted.hash,
            iv: encrypted.iv,
            authTag: encrypted.authTag,
            encryptedSize: encrypted.encryptedData.length,

            filePath: path.relative(
                path.join(__dirname, ".."),
                encryptedFilePath
            )

        });

        await newPaper.save();

        const tx = await contract.registerPaper(encrypted.hash);
        const receipt = await tx.wait();

        console.log(
            "Blockchain Transaction:",
            receipt.hash
        );

        return res.status(201).json({

            message: "Paper encrypted, stored, saved in MongoDB and registered on blockchain successfully",

            paperId: newPaper._id,
            originalName: newPaper.originalName,
            encryption: newPaper.encryption,
            hash: newPaper.hash,
            transactionHash: receipt.hash,
            encryptedSize: newPaper.encryptedSize,
            filePath: newPaper.filePath

        });

    } catch (error) {

        console.error("Upload Error:", error);

        if (newPaper && newPaper._id) {
            await Paper.findByIdAndDelete(newPaper._id).catch(() => {});
        }

        if (encryptedFilePath) {
            await fs.unlink(encryptedFilePath).catch(() => {});
        }

        return res.status(500).json({
            message: error.message
        });

    }

});


// 4. Verify Exam Paper on Blockchain
router.get("/verify/:id", async (req, res) => {

    try {

        const paper = await findPaper(req.params.id, res);

        if (!paper) return;

        const result = await contract.verifyPaper(paper.hash);

        return res.status(200).json({

            message: "Blockchain verification completed",

            paperId: paper._id,
            originalName: paper.originalName,
            hash: paper.hash,

            registeredOnBlockchain: result[0],
            approved: result[1]

        });

    } catch (error) {

        console.error("Verification Error:", error);

        return res.status(500).json({
            message: error.message
        });

    }

});


// 5. Admin Approval API (JWT + Admin Protection)
router.post(
    "/approve/:id",
    authMiddleware,
    adminMiddleware,
    async (req, res) => {

        try {

            const paper = await findPaper(req.params.id, res);

            if (!paper) return;

            const result = await contract.verifyPaper(paper.hash);

            if (!result[0]) {
                return res.status(400).json({
                    message: "Paper is not registered on blockchain"
                });
            }

            if (result[1]) {
                return res.status(400).json({
                    message: "Paper is already approved"
                });
            }

            const tx = await contract.approvePaper(paper.hash);
            const receipt = await tx.wait();

            return res.status(200).json({

                message: "Exam paper approved successfully",

                paperId: paper._id,
                hash: paper.hash,
                approved: true,
                transactionHash: receipt.hash

            });

        } catch (error) {

            console.error("Approval Error:", error);

            return res.status(500).json({
                message: error.message
            });

        }

    }
);


// 6. Secure Decrypt and Download Exam Paper
router.get(
    "/download/:id",
    authMiddleware,
    async (req, res) => {

        try {

            const paper = await findPaper(req.params.id, res);

            if (!paper) return;

            const result = await contract.verifyPaper(paper.hash);

            if (!result[0]) {
                return res.status(403).json({
                    message: "Paper is not registered on blockchain"
                });
            }

            if (!result[1]) {
                return res.status(403).json({
                    message: "Paper is not approved by admin"
                });
            }

            const encryptedFilePath = path.join(
                __dirname,
                "..",
                paper.filePath
            );

            const encryptedData = await fs.readFile(
                encryptedFilePath
            );

            const decryptedData = decryptPaper(
                encryptedData,
                paper.iv,
                paper.authTag
            );

            const pdfHeader = decryptedData
                .subarray(0, 5)
                .toString();

            console.log("PDF header:", pdfHeader);
            console.log("PDF size:", decryptedData.length);

            if (pdfHeader !== "%PDF-") {
                throw new Error(
                    "Decrypted file is not a valid PDF"
                );
            }

            res.status(200);

            res.setHeader(
                "Content-Type",
                "application/pdf"
            );

            res.setHeader(
                "Content-Disposition",
                'attachment; filename="exam-paper.pdf"'
            );

            res.setHeader(
                "Content-Length",
                decryptedData.length
            );

            return res.end(decryptedData);

        } catch (error) {

            console.error("Download Error:", error);

            return res.status(500).json({

                message: "Paper download failed",
                error: error.message

            });

        }

    }
);


// 10. Get All Uploaded Exam Papers (Admin Protected)
router.get(
    "/all",
    authMiddleware,
    adminMiddleware,
    async (req, res) => {

        try {

            const papers = await Paper.find()
                .select("-iv -authTag -filePath")
                .sort({ _id: -1 });

            return res.status(200).json({

                message: "All exam papers fetched successfully",
                totalPapers: papers.length,
                papers: papers

            });

        } catch (error) {

            console.error("Fetch Papers Error:", error);

            return res.status(500).json({

                message: "Error fetching exam papers",
                error: error.message

            });

        }

    }
);


// 11. Get Single Exam Paper by ID (Admin Protected)
router.get(
    "/:id",
    authMiddleware,
    adminMiddleware,
    async (req, res) => {

        try {

            const paper = await findPaper(req.params.id, res);

            if (!paper) return;

            return res.status(200).json({

                message: "Exam paper fetched successfully",

                paper: {
                    _id: paper._id,
                    originalName: paper.originalName,
                    encryption: paper.encryption,
                    hash: paper.hash,
                    encryptedSize: paper.encryptedSize,
                    approved: paper.approved,
                    createdAt: paper.createdAt,
                    uploadedAt: paper.uploadedAt
                }

            });

        } catch (error) {

            console.error("Fetch Single Paper Error:", error);

            return res.status(500).json({

                message: "Error fetching exam paper",
                error: error.message

            });

        }

    }
);


module.exports = router;
