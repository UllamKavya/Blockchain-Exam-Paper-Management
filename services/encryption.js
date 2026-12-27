const crypto = require("crypto");

const getKey = () => {
    const key = process.env.ENCRYPTION_KEY;

    if (!key || !/^[0-9a-fA-F]{64}$/.test(key)) {
        throw new Error("Invalid encryption key");
    }

    return Buffer.from(key, "hex");
};

// Encrypt paper
const encryptPaper = (fileBuffer) => {

    const key = getKey();

    const iv = crypto.randomBytes(12);

    const cipher = crypto.createCipheriv(
        "aes-256-gcm",
        key,
        iv
    );

    const encrypted = Buffer.concat([
        cipher.update(fileBuffer),
        cipher.final()
    ]);

    const authTag = cipher.getAuthTag();

    const hash = crypto
        .createHash("sha256")
        .update(fileBuffer)
        .digest("hex");

    return {
        encryptedData: encrypted,
        iv: iv.toString("hex"),
        authTag: authTag.toString("hex"),
        hash: hash
    };
};

// Decrypt paper
const decryptPaper = (encryptedData, iv, authTag) => {

    const key = getKey();

    const decipher = crypto.createDecipheriv(
        "aes-256-gcm",
        key,
        Buffer.from(iv, "hex")
    );

    decipher.setAuthTag(Buffer.from(authTag, "hex"));

    return Buffer.concat([
        decipher.update(encryptedData),
        decipher.final()
    ]);
};

module.exports = {
    encryptPaper,
    decryptPaper
};