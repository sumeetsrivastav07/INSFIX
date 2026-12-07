import dns from "node:dns";

dns.setServers(["8.8.8.8", "8.8.4.4"]);
import express from "express";
import "dotenv/config";
import connectDB from "./config/db.js";
import authRoutes from "./routes/authRoutes.js";
import userRoutes from "./routes/userRoutes.js";
import cors from "cors";
import eventRoutes from "./routes/eventRoutes.js";
import incidentRoutes from "./routes/incidentRoutes.js";

const app = express();


app.use(cors({
    origin: "http://localhost:5173"
}));

app.use(express.json());
app.use("/api/auth", authRoutes);
app.use("/api/users", userRoutes);
app.use("/api/events", eventRoutes);
app.use("/api/investigations", incidentRoutes);

const PORT = process.env.PORT || 5000;

// Root API
app.get("/", (req, res) => {
    res.status(200).json({
        success: true,
        message: "Welcome to INSFIX - AI-Based Behavioral Threat Detection System"
    });
});

// Health Check API
app.get("/api/health", (req, res) => {
    res.status(200).json({
        success: true,
        message: "INSFIX backend is running successfully",
        status: "healthy"
    });
});

// 404 Handler
app.use((req, res) => {
    res.status(404).json({
        success: false,
        message: "API endpoint not found"
    });
});

// Connect Database, then Start Server
const startServer = async () => {
    await connectDB();

    app.listen(PORT, () => {
        console.log(`INSFIX backend running on port ${PORT}`);
    });
};

startServer();