
require("dotenv").config();

const express = require("express");
const connectDB = require("./config/db");
const paperRoutes = require("./routes/paperRoutes");

// Create Express application
const app = express();

// Middleware
app.use(express.json());

// Connect MongoDB
connectDB();

// Paper routes
app.use("/api/papers", paperRoutes);

// Test API
app.get("/", (req, res) => {
    res.send("Backend is running successfully!");
});

// Start server
app.listen(5000, () => {
    console.log("Server running on port 5000");
});
