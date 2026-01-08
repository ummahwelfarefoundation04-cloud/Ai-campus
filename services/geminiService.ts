import { GoogleGenAI, Type } from "@google/genai";
import { AnalysisResult } from '../types';

const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });

export const analyzeCCTVFrame = async (base64Image: string, knownStudentNames: string[]): Promise<AnalysisResult> => {
  try {
    // Remove header if present
    const cleanBase64 = base64Image.replace(/^data:image\/(png|jpeg|jpg);base64,/, '');

    // Create a dynamic list of names for the prompt
    const namesList = knownStudentNames.map(name => `"${name}"`).join(', ');

    const response = await ai.models.generateContent({
      model: 'gemini-3-flash-preview',
      contents: {
        parts: [
          {
            inlineData: {
              data: cleanBase64,
              mimeType: 'image/jpeg',
            },
          },
          {
            text: `You are a school security AI. Analyze this CCTV frame.
            
            1. Detect ALL people visible in the frame (students).
            2. For EACH person, identify if they are one of the following enrolled students:
               [ ${namesList} ]
            3. If unsure, match to the closest visual profile or mark as unknown/low confidence.
            4. Return a JSON object containing a 'detections' array.
            `,
          },
        ],
      },
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            detections: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  isStudent: { type: Type.BOOLEAN },
                  studentName: { type: Type.STRING },
                  confidence: { type: Type.NUMBER },
                  action: { type: Type.STRING, enum: ["CHECK_IN", "CHECK_OUT"] }
                },
                required: ["isStudent", "studentName", "confidence", "action"]
              }
            }
          }
        }
      }
    });

    const text = response.text;
    if (!text) return { detected: false, detections: [] };

    const parsed = JSON.parse(text);
    return {
      detected: parsed.detections && parsed.detections.length > 0,
      detections: parsed.detections || []
    };

  } catch (error) {
    console.error("Gemini Analysis Error:", error);
    return { detected: false, detections: [] };
  }
};