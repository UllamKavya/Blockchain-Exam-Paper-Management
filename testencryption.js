
require("dotenv").config();

const { encryptPaper, decryptPaper } = require("./services/encryption");

const originalText = Buffer.from("This is a secret exam paper");

const encrypted = encryptPaper(originalText);

console.log("Original Text:", originalText.toString());
console.log("Encrypted Text:", encrypted.encryptedData.toString("hex"));
console.log("SHA-256 Hash:", encrypted.hash);

const decrypted = decryptPaper(
    encrypted.encryptedData,
    encrypted.iv,
    encrypted.authTag
);

console.log("Decrypted Text:", decrypted.toString());

if (originalText.equals(decrypted)) {
    console.log("SUCCESS: Encryption and Decryption Working!");
} else {
    console.log("FAILED: Something went wrong!");
}
