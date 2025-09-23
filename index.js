import 'dotenv/config';
 
import { GoogleGenAI } from "@google/genai";
import express from "express";
import multer from "multer";
import fs from "fs";
import cors from "cors";

const app = express();
const upload = multer();
const ai = new GoogleGenAI({});

//inisilasiasi model AI
const geminiModels = {
  text: "gemini-2.5-flash-lite",
  image: "gemini-2.5-flash",
  audio: "gemini-2.5-flash",
  document: "gemini-2.5-flash-lite",
}

//inilasiasi aplikasi backend/server
app.use(cors()); //.use() --> panggil/bikin middelware
app.use(express.json()); //bisa nerima data json

app.post('/generate-text', async (req, res) => {

  const { message } = req.body || {};

  if (!message || typeof message !== 'string') {
    res.status(400).json({ message: "Pesan tidak ada atau format-nya tidak sesuai!" });
    return;
  }

  const response = await ai.models.generateContent({
    contents: message,
    model: geminiModels.text,
  });

  res.status(200).json({ reply: response.text });
});

// Generate From Image
app.post('/generate-from-image', upload.single('image'), async (req, res) => {
  try {
    // ambil prompt dari body
    const { prompt } = req.body;

    // validasi prompt
    if (!prompt) {
      return res.status(400).json({ error: "Prompt harus disertakan di body" });
    }

    // pastikan ada file yang diupload
    if (!req.file) {
      return res.status(400).json({ error: "Image harus diupload" });
    }

    // convert file ke base64
    const imageBase64 = req.file.buffer.toString('base64');

    // panggil model Gemini
    const resp = await ai.models.generateContent({
      model: geminiModels.image, // pakai model image
      contents: [
        { role: "user", parts: [{ text: prompt }] },
        { role: "user", parts: [{ inlineData: { mimeType: req.file.mimetype, data: imageBase64 } }] }
      ]
    });

    // kirim balik hasil
    res.json({ result: resp.text });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Generate From Document
app.post('/generate-from-document', upload.single('document'), async (req, res) => {
  try {
    // ambil prompt dari body
    const { prompt } = req.body;

    // validasi prompt & file
    if (!req.file) {
      return res.status(400).json({ error: "Document harus diupload" });
    }

    // convert dokumen ke base64
    const docBase64 = req.file.buffer.toString('base64');

    // kalau prompt kosong, kasih default
    const userPrompt = prompt || "Ringkas dokumen berikut:";

    // panggil Gemini
    const resp = await ai.models.generateContent({
      model: geminiModels.document, // gunakan model document
      contents: [
        { role: "user", parts: [{ text: userPrompt }] },
        { role: "user", parts: [{ inlineData: { mimeType: req.file.mimetype, data: docBase64 } }] }
      ]
    });

    // kirim hasil
    res.json({ result: resp.text });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Generate From Audio
app.post('/generate-from-audio', upload.single('audio'), async (req, res) => {
  try {
    const { prompt } = req.body;

    // Validasi file
    if (!req.file) {
      return res.status(400).json({ error: "Audio harus diupload" });
    }

    // Convert audio ke base64
    const audioBase64 = req.file.buffer.toString('base64');

    // Default prompt kalau kosong
    const userPrompt = prompt || "Transkrip audio berikut:";

    // Panggil Gemini
    const resp = await ai.models.generateContent({
      model: geminiModels.audio, // gunakan model audio
      contents: [
        { role: "user", parts: [{ text: userPrompt }] },
        { role: "user", parts: [{ inlineData: { mimeType: req.file.mimetype, data: audioBase64 } }] }
      ]
    });

    // Kirim hasil ke client
    res.json({ result: resp.text });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});




// async function main() {
//   const response = await ai.models.generateContent({
//     model: "gemini-2.5-flash",
//     contents: "Halo Dunia",
//   });
//   console.log(response.text);
// }

// await main();

app.listen(3000, () => console.log("Server berjalan di http://localhost:3000"));