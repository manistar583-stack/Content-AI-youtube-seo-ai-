import express from "express";
import path from "path";
import { createServer as createViteServer } from "vite";
import { GoogleGenAI, Type, Schema } from "@google/genai";
import OpenAI from "openai";
import Anthropic from "@anthropic-ai/sdk";

const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });

// Initialize optional providers lazily
let openaiClient: OpenAI | null = null;
let groqClient: OpenAI | null = null;
let xaiClient: OpenAI | null = null;
let anthropicClient: Anthropic | null = null;

async function executeAI(provider: string, prompt: string, systemInstruction: string, schemaObj?: any): Promise<string> {
  const finalPrompt = schemaObj 
    ? `${prompt}\n\nIMPORTANT: You must return ONLY valid JSON that matches the following schema:\n${JSON.stringify(schemaObj, null, 2)}`
    : prompt;

  if (provider === "openai" || provider === "gpt-4o") {
    if (!openaiClient) {
      if (!process.env.OPENAI_API_KEY) throw new Error("OPENAI_API_KEY not found");
      openaiClient = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });
    }
    const response = await openaiClient.chat.completions.create({
      model: "gpt-4o-mini",
      response_format: schemaObj ? { type: "json_object" } : undefined,
      messages: [
        { role: "system", content: systemInstruction },
        { role: "user", content: finalPrompt }
      ]
    });
    return response.choices[0].message.content || "";
  } 
  
  if (provider === "groq") {
    if (!groqClient) {
      if (!process.env.GROQ_API_KEY) throw new Error("GROQ_API_KEY not found");
      groqClient = new OpenAI({ apiKey: process.env.GROQ_API_KEY, baseURL: "https://api.groq.com/openai/v1" });
    }
    const response = await groqClient.chat.completions.create({
      model: "llama3-70b-8192",
      response_format: schemaObj ? { type: "json_object" } : undefined,
      messages: [
        { role: "system", content: systemInstruction },
        { role: "user", content: finalPrompt }
      ]
    });
    return response.choices[0].message.content || "";
  }

  if (provider === "grok") {
    if (!xaiClient) {
      if (!process.env.XAI_API_KEY) throw new Error("XAI_API_KEY not found");
      xaiClient = new OpenAI({ apiKey: process.env.XAI_API_KEY, baseURL: "https://api.x.ai/v1" });
    }
    const response = await xaiClient.chat.completions.create({
      model: "grok-2-latest",
      response_format: schemaObj ? { type: "json_object" } : undefined,
      messages: [
        { role: "system", content: systemInstruction },
        { role: "user", content: finalPrompt }
      ]
    });
    return response.choices[0].message.content || "";
  }

  if (provider === "anthropic") {
    if (!anthropicClient) {
      if (!process.env.ANTHROPIC_API_KEY) throw new Error("ANTHROPIC_API_KEY not found");
      anthropicClient = new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY });
    }
    const response = await anthropicClient.messages.create({
      model: "claude-3-5-sonnet-20241022",
      max_tokens: 4000,
      system: systemInstruction,
      messages: [
        { role: "user", content: finalPrompt + (schemaObj ? "\n\nPlease output raw JSON inside a ```json block." : "") }
      ]
    });
    return "text" in response.content[0] ? response.content[0].text : "";
  }

  // Fallback to Gemini
  if (!process.env.GEMINI_API_KEY) {
    throw new Error("GEMINI_API_KEY is not configured");
  }
  
  const config: any = {
    systemInstruction,
    temperature: 0.7,
  };
  
  if (schemaObj) {
    // Basic conversion to GenAI SDK schema (for things we're doing)
    config.responseMimeType = "application/json";
    // We omit exact Schema typing here for flexibility when passing raw JSON schemas
  }

  const response = await ai.models.generateContent({
    model: "gemini-2.5-flash",
    contents: finalPrompt,
    config,
  });
  return response.text || "";
}

async function startServer() {
  const app = express();
  const PORT = 3000;

  app.use(express.json());

  app.post("/api/optimize", async (req, res) => {
    try {
      const { topic, audience } = req.body;
      if (!topic) {
        return res.status(400).json({ error: "Topic is required" });
      }

      if (!process.env.GEMINI_API_KEY) {
        return res.status(500).json({ error: "GEMINI_API_KEY is not configured" });
      }

      const responseSchema: Schema = {
        type: Type.OBJECT,
        properties: {
          keywords: {
            type: Type.OBJECT,
            properties: {
              primary: { type: Type.STRING },
              secondary: { type: Type.ARRAY, items: { type: Type.STRING } },
              longTail: { type: Type.ARRAY, items: { type: Type.STRING } },
            },
            required: ["primary", "secondary", "longTail"],
          },
          titles: {
            type: Type.ARRAY,
            items: { type: Type.STRING },
            description: "8 high-CTR title options",
          },
          description: {
            type: Type.STRING,
            description: "SEO-Optimized Description. First 120-150 characters must be extremely strong. Include keywords naturally, timestamps, calls to action, and link placeholders.",
          },
          tags: {
            type: Type.ARRAY,
            items: { type: Type.STRING },
            description: "20 targeted tags",
          },
          hashtags: {
            type: Type.ARRAY,
            items: { type: Type.STRING },
            description: "8-12 currently trending and relevant hashtags",
          },
          thumbnails: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                concept: { type: Type.STRING },
                prompt: { type: Type.STRING, description: "Detailed image generation prompt for Gemini, Flux, Midjourney" },
                textOverlay: { type: Type.STRING },
                whyItWorks: { type: Type.STRING },
                colorsAndStyle: { type: Type.STRING },
              },
              required: ["concept", "prompt", "textOverlay", "whyItWorks", "colorsAndStyle"],
            },
            description: "6 strong thumbnail concepts",
          },
          chapters: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                time: { type: Type.STRING },
                title: { type: Type.STRING },
              },
              required: ["time", "title"],
            },
          },
          competitors: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                archetype: { type: Type.STRING },
                description: { type: Type.STRING },
                differentiationStrategy: { type: Type.STRING },
              },
              required: ["archetype", "description", "differentiationStrategy"],
            },
            description: "5 common YouTube channel archetypes currently dominating this topic, and strategic angles to differentiate.",
          },
          seoScore: {
            type: Type.OBJECT,
            properties: {
              score: { type: Type.INTEGER },
              suggestions: { type: Type.ARRAY, items: { type: Type.STRING } },
            },
            required: ["score", "suggestions"],
          },
          growthTips: {
            type: Type.OBJECT,
            properties: {
              bestTime: { type: Type.STRING },
              length: { type: Type.STRING },
              endScreen: { type: Type.ARRAY, items: { type: Type.STRING } },
              watchTime: { type: Type.ARRAY, items: { type: Type.STRING } },
            },
            required: ["bestTime", "length", "endScreen", "watchTime"],
          },
        },
        required: [
          "keywords",
          "titles",
          "description",
          "tags",
          "hashtags",
          "thumbnails",
          "chapters",
          "competitors",
          "seoScore",
          "growthTips",
        ],
      };

      const systemInstruction = `You are an expert YouTube SEO Optimizer and Growth Specialist named "Content AI".
Focus only on white-hat organic growth. Prioritize high CTR and watch time. Use latest algorithm trends. Make thumbnails highly clickable but not misleading. Be creative and strategic. Return output strictly matching the requested JSON schema.`;

      let resultText = await executeAI(
        req.body.provider || "gemini",
        `Please fully optimize the following YouTube video topic, niche, or rough title: "${topic}".${audience ? ` The target audience is: "${audience}". Tailor the titles, descriptions, and keywords to resonate directly with this persona.` : ''}`,
        systemInstruction,
        responseSchema
      );

      // Clean Markdown blocks if anthropic or standard models return them
      resultText = resultText.replace(/```json/gi, '').replace(/```/g, '').trim();

      if (!resultText) {
        throw new Error("No response generated");
      }

      res.setHeader('Content-Type', 'application/json');
      res.send(resultText);
    } catch (error: any) {
      console.error("Error generating optimization:", error);
      res.status(500).json({ error: error.message || "Failed to generate optimization" });
    }
  });

  app.get("/api/trends", async (req, res) => {
    try {
      const resultString = await executeAI(
        (req.query.provider as string) || "gemini",
        "What are the current popular trending topics or niches on YouTube right now? Give me 5 specific trending topics (short names/phrases). Return ONLY a valid JSON array of 5 strings. Example: [\"topic 1\", \"topic 2\", \"topic 3\", \"topic 4\", \"topic 5\"]",
        "You are a trend analyzer. Your only output must be a valid JSON array of strings. Do not include markdown formatting or any other text.",
      );

      let resultText = resultString || "[]";
      resultText = resultText.replace(/```json/gi, '').replace(/```/g, '').trim();

      res.setHeader('Content-Type', 'application/json');
      res.send(resultText);
    } catch (error: any) {
      console.error("Error fetching trends:", error);
      res.status(500).json({ error: error.message || "Failed to fetch trends" });
    }
  });

  app.post("/api/report", async (req, res) => {
    try {
      if (!process.env.GEMINI_API_KEY) {
        return res.status(500).json({ error: "GEMINI_API_KEY is not configured" });
      }

      const { report } = req.body;
      if (!report) {
         return res.status(400).json({ error: "Report text is required" });
      }

      const responseSchema: Schema = {
        type: Type.OBJECT,
        properties: {
          reply: { type: Type.STRING, description: "Detailed reply troubleshooting the issue or acknowledging the feedback" }
        },
        required: ["reply"]
      };

      let resultString = await executeAI(
        req.body.provider || "gemini",
        `A user has submitted the following issue or feedback for our Content AI application:\n\n"${report}"\n\nAct as a helpful technical support AI. Analyze their report, provide a friendly acknowledgment, and offer immediate troubleshooting steps or a possible workaround. Keep it professional, concise, and structured.`,
        "You are the AI technical support agent for Content AI, a SaaS platform for YouTube creators.",
        responseSchema
      );

      resultString = resultString.replace(/```json/gi, '').replace(/```/g, '').trim();
      const replyData = JSON.parse(resultString || "{}");
      res.json(replyData);
    } catch (error: any) {
      console.error("Error handling report:", error);
      res.status(500).json({ error: error.message || "Failed to handle report" });
    }
  });

  app.post("/api/alternatives", async (req, res) => {
    try {
      const { topic, audience } = req.body;
      if (!topic) {
        return res.status(400).json({ error: "Topic is required" });
      }

      if (!process.env.GEMINI_API_KEY) {
        return res.status(500).json({ error: "GEMINI_API_KEY is not configured" });
      }

      const responseSchema: Schema = {
        type: Type.ARRAY,
        items: {
          type: Type.OBJECT,
          properties: {
            hook: { type: Type.STRING },
            angle: { type: Type.STRING }
          },
          required: ["hook", "angle"]
        },
        description: "List of 3 alternative angles or hooks for the video topic."
      };

      let resultText = await executeAI(
        req.body.provider || "gemini",
        `Provide 3 alternative angles or \"hooks\" for a YouTube video about: \"${topic}\".${audience ? ` The target audience is: \"${audience}\". Base the alternative hooks around what would be most compelling and surprising to this specific demographic.` : ''} Make them highly engaging and differentiated.`,
        "You are an expert YouTube SEO Optimizer.",
        responseSchema
      );

      resultText = resultText.replace(/```json/gi, '').replace(/```/g, '').trim();

      if (!resultText) {
        throw new Error("No response generated");
      }

      res.setHeader('Content-Type', 'application/json');
      res.send(resultText);
    } catch (error: any) {
      console.error("Error generating alternatives:", error);
      res.status(500).json({ error: error.message || "Failed to generate alternatives" });
    }
  });

  app.post("/api/generate-thumbnail", async (req, res) => {
    try {
      const { prompt } = req.body;
      if (!prompt) {
        return res.status(400).json({ error: "Prompt is required" });
      }

      if (!process.env.GEMINI_API_KEY) {
        return res.status(500).json({ error: "GEMINI_API_KEY is not configured" });
      }

      const response = await ai.models.generateContent({
        model: 'gemini-2.5-flash-image',
        contents: {
          parts: [{ text: prompt }]
        },
        config: {
          imageConfig: {
            aspectRatio: "16:9",
          }
        }
      });

      let base64Output = '';
      let mimeType = 'image/png';
      
      const candidateParts = response.candidates?.[0]?.content?.parts || [];
      for (const part of candidateParts) {
        if (part.inlineData) {
          base64Output = part.inlineData.data;
          mimeType = part.inlineData.mimeType || 'image/png';
          break;
        }
      }

      if (!base64Output) {
        throw new Error("Failed to generate image data");
      }

      res.json({ image: `data:${mimeType};base64,${base64Output}` });
    } catch (error: any) {
      if (!error?.message?.includes('429') && !error?.message?.includes('Quota') && error?.status !== 'RESOURCE_EXHAUSTED') {
        console.error("Error generating thumbnail:", error);
      }
      
      // Fallback for any errors to prevent application breakage in the free tier
      try {
        const fallbackPrompt = typeof req.body?.prompt === 'string' ? req.body.prompt : 'thumbnail';
        const seed = encodeURIComponent(fallbackPrompt.slice(0, 20));
        return res.json({ image: `https://picsum.photos/seed/${seed}/1280/720` });
      } catch (fallbackError) {
        return res.json({ image: `https://picsum.photos/1280/720` });
      }
    }
  });

  app.post("/api/generate-script", async (req, res) => {
    try {
      const { description, hooks, audience } = req.body;
      if (!description) {
        return res.status(400).json({ error: "Description is required" });
      }

      const responseSchema = {
        type: "object",
        properties: {
          acts: {
            type: "array",
            items: {
              type: "object",
              properties: {
                actNumber: { type: "number" },
                title: { type: "string" },
                scriptContent: { type: "string" },
                visualCues: { type: "string" },
                pacing: { type: "string" }
              },
              required: ["actNumber", "title", "scriptContent", "visualCues", "pacing"]
            }
          }
        },
        required: ["acts"]
      };

      let resultString = await executeAI(
        req.body.provider || "gemini",
        `Draft a structured 3-act YouTube video script based on this video description:\n\n${description}\n\nHooks available:\n${hooks ? hooks.join('\n') : "None"}\n\nAudience:\n${audience || 'General'}\n\nInclude visual cues and pacing recommendations suitable for the target audience.`,
        "You are a master YouTube scriptwriter. Your job is to take a description and hooks and turn it into a structured 3-act YouTube video script. Return ONLY JSON.",
        responseSchema
      );

      resultString = resultString.replace(/```json/gi, '').replace(/```/g, '').trim();
      res.json(JSON.parse(resultString || "{}"));
    } catch (error: any) {
      console.error("Error generating script:", error);
      res.status(500).json({ error: error.message || "Failed to generate script" });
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
