import { GoogleGenAI } from "@google/genai";

const apiKey = process.env.GEMINI_API_KEY;
if (!apiKey) {
  console.warn("GEMINI_API_KEY is not set in the environment.");
}

export const ai = new GoogleGenAI({ apiKey: apiKey || "" });

export async function transcribeAudio(base64Audio: string, mimeType: string) {
  const model = "gemini-3-flash-preview";
  const prompt = "Transcribe this meeting audio. Identify different speakers if possible (Speaker A, Speaker B, etc.). Format as segments with timestamps if you can, otherwise just provide the full text. Be extremely accurate.";

  const response = await ai.models.generateContent({
    model,
    contents: [
      {
        parts: [
          { text: prompt },
          { inlineData: { data: base64Audio, mimeType } }
        ]
      }
    ]
  });

  return response.text;
}

export async function summarizeTranscript(transcript: string) {
  const model = "gemini-3-flash-preview";
  const prompt = `Based on this meeting transcript, provide:
  1. A clear overview of the discussion.
  2. A list of key points discussed.
  3. A list of specific action items and who they are assigned to (if known).
  Return result in JSON format with fields: overview (string), keyPoints (string array), actionItems (string array).`;

  const response = await ai.models.generateContent({
    model,
    contents: transcript,
    config: {
      responseMimeType: "application/json",
      systemInstruction: "You are a professional meeting assistant. Structure your findings clearly."
    }
  });

  const text = response.text;
  const cleanedJson = text.replace(/```json\n?|```/g, "").trim();
  return JSON.parse(cleanedJson);
}


