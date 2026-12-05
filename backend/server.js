import express from "express";
import "dotenv/config";

const app = express();

app.use(express.json());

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

// 404 - Route Not Found
app.use((req, res) => {
    res.status(404).json({
        success: false,
        message: "API endpoint not found"
    });
});

app.listen(PORT, () => {
    console.log(`INSFIX backend running on port ${PORT}`);
});