
require("dotenv").config();

const express = require("express");
const connectDB = require("./config/db");

const paperRoutes = require("./routes/paperRoutes");
const authRoutes = require("./routes/authRoutes");

const app = express();
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Middleware
app.use(express.json());

// Paper routes
app.use("/api/papers", paperRoutes);

// Authentication routes
app.use("/api/auth", authRoutes);

// Test API
app.get("/", (req, res) => {
    res.send("Backend is running successfully!");
});

// Start server after MongoDB connection
const startServer = async () => {
    await connectDB();

    app.listen(5000, () => {
        console.log("Server running on port 5000");
    });
};

startServer();
