require("dotenv").config();

const express = require("express");
const helmet = require("helmet");
const rateLimit = require("express-rate-limit");
const OpenAI = require("openai");
const path = require("path");

const app = express();
const PORT = Number(process.env.PORT || 3000);
const MODEL = process.env.OPENAI_MODEL || "gpt-4.1-mini";
const MAX_IMAGE_BYTES = 5 * 1024 * 1024;

if (!process.env.OPENAI_API_KEY) {
  console.error("OPENAI_API_KEY belum diatur. Salin .env.example menjadi .env dan isi API key.");
  process.exit(1);
}

const openai = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });

app.disable("x-powered-by");
app.use(helmet({
  contentSecurityPolicy: {
    directives: {
      defaultSrc: ["'self'"],
      scriptSrc: ["'self'"],
      styleSrc: ["'self'", "'unsafe-inline'", "https://fonts.googleapis.com"],
      fontSrc: ["'self'", "https://fonts.gstatic.com", "data:"],
      imgSrc: ["'self'", "data:", "blob:"],
      connectSrc: ["'self'"],
      mediaSrc: ["'self'", "blob:"],
      objectSrc: ["'none'"],
      frameAncestors: ["'none'"]
    }
  }
}));
app.use(express.json({ limit: "8mb" }));
app.use("/api/", rateLimit({
  windowMs: 60 * 1000,
  limit: 20,
  standardHeaders: "draft-7",
  legacyHeaders: false,
  message: { error: "Terlalu banyak permintaan. Coba lagi sebentar." }
}));
app.use(express.static(path.join(__dirname, "public")));

const allowedImageTypes = new Set(["image/jpeg", "image/png", "image/webp", "image/gif"]);

app.get("/api/health", (_req, res) => {
  res.json({ ok: true, model: MODEL, app: "NEURA AI PRO" });
});

app.post("/api/chat", async (req, res) => {
  try {
    const { messages, image } = req.body || {};
    if (!Array.isArray(messages) || messages.length === 0 || messages.length > 20) {
      return res.status(400).json({ error: "Format percakapan tidak valid (maksimal 20 pesan)." });
    }

    const clean = [];
    for (const item of messages) {
      if (!item || !["user", "assistant"].includes(item.role) || typeof item.content !== "string") {
        return res.status(400).json({ error: "Pesan tidak valid." });
      }
      const content = item.content.trim().slice(0, 8000);
      if (content) clean.push({ role: item.role, content });
    }
    if (!clean.length || clean[clean.length - 1].role !== "user") {
      return res.status(400).json({ error: "Pesan pengguna terakhir tidak ditemukan." });
    }

    const input = clean.map((m, index) => {
      if (index === clean.length - 1 && image) {
        if (typeof image.dataUrl !== "string" || !/^data:image\/(jpeg|png|webp|gif);base64,/.test(image.dataUrl)) {
          throw new Error("Format gambar tidak didukung.");
        }
        const base64 = image.dataUrl.split(",")[1] || "";
        const bytes = Buffer.from(base64, "base64");
        if (!bytes.length || bytes.length > MAX_IMAGE_BYTES) throw new Error("Ukuran gambar maksimal 5 MB.");
        const mime = image.dataUrl.slice(5, image.dataUrl.indexOf(";"));
        if (!allowedImageTypes.has(mime)) throw new Error("Jenis gambar tidak didukung.");
        return {
          role: m.role,
          content: [
            { type: "input_text", text: m.content || "Jelaskan gambar ini." },
            { type: "input_image", image_url: image.dataUrl }
          ]
        };
      }
      return { role: m.role, content: m.content };
    });

    const response = await openai.responses.create({
      model: MODEL,
      instructions: "Kamu adalah NEURA, asisten AI yang ramah, cerdas, jelas, dan membantu. Jawab dalam bahasa yang digunakan pengguna. Jika pengguna bertanya dalam bahasa Indonesia, jawab dalam bahasa Indonesia. Untuk pertanyaan tentang gambar, jelaskan hanya hal yang benar-benar terlihat.",
      input,
      max_output_tokens: 1200
    });

    res.json({ reply: response.output_text || "Maaf, aku belum bisa menghasilkan jawaban. Coba ulangi pertanyaanmu." });
  } catch (error) {
    console.error("Chat API error:", error.message);
    const status = error.status && error.status >= 400 && error.status < 500 ? error.status : 500;
    res.status(status).json({
      error: status === 429
        ? "Kuota atau batas permintaan API tercapai. Periksa billing dan limit API."
        : (status === 401
          ? "API Key tidak valid. Periksa OPENAI_API_KEY di file .env."
          : (error.message.includes("gambar") || error.message.includes("Format")
            ? error.message
            : "Terjadi kendala saat menghubungi AI. Periksa konfigurasi API lalu coba lagi."))
    });
  }
});

app.get("*", (_req, res) => res.sendFile(path.join(__dirname, "public", "index.html")));

app.listen(PORT, () => console.log(`NEURA AI PRO berjalan di http://localhost:${PORT}`));
