const mongoose = require("mongoose");

const paperSchema = new mongoose.Schema({

    originalName: {
        type: String,
        required: true
    },

    encryption: {
        type: String,
        default: "AES-256-GCM"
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
        type: Number
    },

    filePath: {
        type: String,
        required: true
    }

}, {
    timestamps: true
});

module.exports = mongoose.model("Paper", paperSchema);