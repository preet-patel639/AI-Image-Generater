import express from "express";
import path from "path";
import { fileURLToPath } from "url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = process.env.PORT || 3000;

const OPENROUTER_API_KEY =
    process.env.OPENROUTER_API_KEY ||
    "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";
const OPENROUTER_MODEL = process.env.OPENROUTER_MODEL || "openai/gpt-image-1";

app.use(express.json({ limit: "2mb" }));
app.use(express.static(__dirname));

app.get("/favicon.ico", (_req, res) => {
    res.status(204).end();
});

app.post("/api/generate-image", async (req, res) => {
    try {
        const prompt = req.body?.prompt?.trim();

        if (!prompt) {
            return res.status(400).json({ error: "Prompt is required." });
        }

        if (!OPENROUTER_API_KEY || OPENROUTER_API_KEY === "sk-or-your-key-here") {
            return res.status(500).json({
                error: "OpenRouter API key is missing. Set OPENROUTER_API_KEY in your server."
            });
        }

        const response = await fetch("https://openrouter.ai/api/v1/chat/completions", {
            method: "POST",
            headers: {
                "Content-Type": "application/json",
                "Authorization": `Bearer ${OPENROUTER_API_KEY}`,
                "HTTP-Referer": `http://localhost:${PORT}`,
                "X-Title": "Simple AI Image Generator"
            },
            body: JSON.stringify({
                model: OPENROUTER_MODEL,
                modalities: ["image", "text"],
                messages: [
                    {
                        role: "user",
                        content: prompt
                    }
                ]
            })
        });

        const data = await response.json();

        if (!response.ok) {
            const message =
                data?.error?.message ||
                data?.message ||
                "Failed to generate image from OpenRouter.";
            return res.status(response.status).json({ error: message });
        }

        const imageUrl =
            data?.choices?.[0]?.message?.images?.[0]?.image_url?.url ||
            data?.choices?.[0]?.message?.image_url?.url ||
            data?.data?.[0]?.url ||
            null;

        if (!imageUrl) {
            return res.status(502).json({
                error: "Image generated response was received, but no image URL was returned."
            });
        }

        return res.json({
            success: true,
            imageUrl
        });
    } catch (error) {
        console.error("Image generation error:", error);
        return res.status(500).json({
            error: error.message || "Internal server error."
        });
    }
});

app.get("*", (_req, res) => {
    res.sendFile(path.join(__dirname, "index.html"));
});

app.listen(PORT, () => {
    console.log(`Server running at http://localhost:${PORT}`);
});





