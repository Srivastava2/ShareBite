const path = require("path");
const fs = require("fs");
require("dotenv").config({ path: path.join(__dirname, ".env") });
require("dotenv").config();
const express = require("express");
const cors = require("cors");
const connectDB = require("./config/db");

const authRoutes = require("./routes/authRoutes");
const foodRoutes = require("./routes/foodRoutes");
const messageRoutes = require("./routes/messageRoutes");
const authMiddleware = require("./middleware/authMiddleware");
const authController = require("./controllers/authController");

const app = express();

// CORS configuration
app.use(cors({
    origin: true,
    credentials: true
}));

app.use(express.json());

// Routes
app.use("/api/auth", authRoutes);
app.use("/api/food", foodRoutes);
app.use("/api/messages", messageRoutes);

// Alias /api/users/me for AuthContext compatibility
app.get("/api/users/me", authMiddleware, authController.getMe);

// Health check route
app.get("/api/health", (req, res) => {
    res.json({
        status: "ok",
        message: "ShareBite API is running healthy!",
        timestamp: new Date().toISOString()
    });
});

// Serve static frontend files from 'dist' folder if built
const distPath = path.join(__dirname, "../dist");
if (fs.existsSync(distPath)) {
    app.use(express.static(distPath));
}

// For all non-API GET requests, serve React's index.html if present, else show API status
app.use((req, res, next) => {
    if (req.path.startsWith("/api") || req.method !== "GET") {
        return next();
    }
    const indexPath = path.join(distPath, "index.html");
    if (fs.existsSync(indexPath)) {
        return res.sendFile(indexPath);
    }
    res.json({
        message: "ShareBite API backend is running successfully!",
        health: "/api/health",
        docs: {
            auth: "/api/auth",
            food: "/api/food",
            messages: "/api/messages"
        }
    });
});

// Global 404 handler for API routes
app.use((req, res) => {
    res.status(404).json({ message: `Route ${req.originalUrl} not found` });
});

// Global Error Handler
app.use((err, req, res, next) => {
    console.error("Unhandled error:", err);
    res.status(err.status || 500).json({
        message: err.message || "Internal server error"
    });
});

const PORT = process.env.PORT || 5000;

const server = app.listen(PORT, '0.0.0.0', () => {
    console.log(`ShareBite backend running on port ${PORT}`);
    connectDB();
});

server.on('error', (err) => {
    if (err.code === 'EADDRINUSE') {
        console.error(`\n[ERROR] Port ${PORT} is already in use by another process!`);
        console.error(`- On Windows: Run 'netstat -ano | findstr :${PORT}' and terminate that process, or restart.`);
        console.error(`- On macOS: Disable AirPlay Receiver in System Settings > General > AirDrop & AirPlay, or run: kill -9 $(lsof -ti :${PORT})\n`);
    } else {
        console.error(`[ERROR] Server failed to start:`, err.message);
    }
});