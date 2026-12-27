
const mongoose = require("mongoose");

const paperSchema = new mongoose.Schema({
    originalName: {
        type: String,
        required: true
    },

    hash: {
        type: String,
        required: true,
        unique: true
    },

    iv: {
        type: String,
        required: true
    },

    authTag: {
        type: String,
        required: true
    },

    encryptedSize: {
        type: Number,
        required: true
    },

    encryption: {
        type: String,
        default: "AES-256-GCM"
    },

    filePath: {
        type: String,
        required: true
    },

    uploadedAt: {
        type: Date,
        default: Date.now
    }
});

module.exports = mongoose.model("Paper", paperSchema);
