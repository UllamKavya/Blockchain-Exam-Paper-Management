const mongoose = require("mongoose");

const connectDB = async () => {
    try {
        console.log("MongoDB URL:", process.env.MONGO_URI ? "Found" : "Missing");

        await mongoose.connect(process.env.MONGO_URI);

        console.log("MongoDB Connected Successfully");
    } catch (error) {
        console.log("MongoDB Connection Failed:", error.message);
    }
};

module.exports = connectDB;