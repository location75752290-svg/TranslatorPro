import express from "express";
import path from "path";
import fs from "fs";
import { createServer as createViteServer } from "vite";
import { GoogleGenAI } from "@google/genai";
import dotenv from "dotenv";
import AdmZip from "adm-zip";

dotenv.config();

const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });

async function startServer() {
  const app = express();
  const PORT = 3000;

  app.use(express.json({ limit: '50mb' }));
  app.use(express.urlencoded({ limit: '50mb', extended: true }));

  // API routes
  app.post("/api/translate", async (req, res) => {
    try {
      const { text, targetLanguage, sourceLanguage } = req.body;
      const prompt = `Translate the following text from ${sourceLanguage || 'auto-detect'} to ${targetLanguage}.
Respond ONLY with the translated text, nothing else.
Text: ${text}`;
      
      const response = await ai.models.generateContent({
        model: 'gemini-2.5-flash',
        contents: prompt,
      });
      res.json({ result: response.text?.trim() });
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  });

  app.post("/api/grammar", async (req, res) => {
    try {
      const { text } = req.body;
      const prompt = `Act as an expert English grammar checker. 
Review the following text. If it is correct, respond with "Correct". 
If there are errors, provide the corrected text, followed by a brief explanation of the mistakes.
Format your response clearly.
Text: ${text}`;
      
      const response = await ai.models.generateContent({
        model: 'gemini-2.5-flash',
        contents: prompt,
      });
      res.json({ result: response.text?.trim() });
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  });

  app.post("/api/dictionary", async (req, res) => {
    try {
      const { word } = req.body;
      const prompt = `Act as a comprehensive English dictionary. 
Provide the following information for the word "${word}":
1. Meaning (Definition)
2. Pronunciation (IPA)
3. Synonyms (up to 3)
4. Antonyms (up to 3)
5. Example sentences (2 examples)
Format the output cleanly in Markdown.`;
      
      const response = await ai.models.generateContent({
        model: 'gemini-2.5-flash',
        contents: prompt,
      });
      res.json({ result: response.text?.trim() });
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  });

  app.post("/api/ocr", async (req, res) => {
    try {
      const { imageBase64, mimeType } = req.body;
      const prompt = `Extract all the text from this image or document. Only return the extracted text, nothing else.`;
      
      const response = await ai.models.generateContent({
        model: 'gemini-2.5-flash',
        contents: [
          { inlineData: { data: imageBase64, mimeType } },
          prompt
        ],
      });
      res.json({ result: response.text?.trim() });
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  });

  app.get("/api/export-source", (req, res) => {
    try {
      const zip = new AdmZip();
      const excludeDirs = ['node_modules', 'dist', '.git', '.firebase'];

      function addDirectoryToZip(dirPath: string, zipPath: string) {
        if (!fs.existsSync(dirPath)) return;
        const items = fs.readdirSync(dirPath);
        for (const item of items) {
          if (excludeDirs.includes(item)) continue;
          
          const fullPath = path.join(dirPath, item);
          const stat = fs.statSync(fullPath);
          
          if (stat.isDirectory()) {
            addDirectoryToZip(fullPath, path.join(zipPath, item));
          } else {
            zip.addLocalFile(fullPath, zipPath);
          }
        }
      }

      addDirectoryToZip(process.cwd(), '');
      
      const zipBuffer = zip.toBuffer();
      res.set('Content-Type', 'application/zip');
      res.set('Content-Disposition', 'attachment; filename=TranslatorPro-SourceCode.zip');
      res.send(zipBuffer);
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  });

  // Vite middleware for development
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });
}

startServer();
