import express from "express";
import "dotenv/config";

const app = express();

app.use(express.json());

const PORT = process.env.PORT || 5000;

// Health Check API
app.get("/api/health", (req, res) => {
    res.status(200).json({
        success: true,
        message: "INSFIX backend is running successfully",
        status: "healthy"
    });
});

app.listen(PORT, () => {
    console.log(`INSFIX backend running on port ${PORT}`);
});