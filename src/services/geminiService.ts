import { GoogleGenAI, Type } from "@google/genai";

let aiInstance: GoogleGenAI | null = null;

function getAI() {
  if (aiInstance) return aiInstance;
  
  const apiKey = process.env.GEMINI_API_KEY || localStorage.getItem('GEMINI_API_KEY');
  
  if (!apiKey) {
    throw new Error("MISSING_API_KEY");
  }
  
  aiInstance = new GoogleGenAI({ apiKey });
  return aiInstance;
}

export interface RecognizedGrid {
  rows: number;
  cols: number;
  cells: (number | null)[][];
}

export async function recognizeGridFromImage(base64Image: string, mimeType: string): Promise<RecognizedGrid> {
  const prompt = `Analyze this Slitherlink puzzle image. 
Identify the grid dimensions (number of rows and columns of cells) and the numbers (0, 1, 2, or 3) inside each cell. 
Return the data in JSON format.
Empty cells should be null.
The grid should be a 2D array of numbers or null.`;

  return callGemini(base64Image, mimeType, prompt);
}

export async function recheckGrid(base64Image: string, mimeType: string, currentGrid: (number | null)[][]): Promise<RecognizedGrid> {
  const prompt = `I have already analyzed this Slitherlink puzzle image, but there might be mistakes in the current grid.
Current grid state: ${JSON.stringify(currentGrid)}

Please re-examine the image carefully and provide the CORRECTED grid dimensions and cell numbers.
Return the data in JSON format.
Empty cells should be null.`;

  return callGemini(base64Image, mimeType, prompt);
}

async function callGemini(base64Image: string, mimeType: string, prompt: string): Promise<RecognizedGrid> {
  const ai = getAI();
  const response = await ai.models.generateContent({
    model: "gemini-3-flash-preview",
    contents: [
      {
        parts: [
          { inlineData: { data: base64Image, mimeType } },
          { text: prompt }
        ]
      }
    ],
    config: {
      responseMimeType: "application/json",
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          rows: { type: Type.INTEGER },
          cols: { type: Type.INTEGER },
          cells: {
            type: Type.ARRAY,
            items: {
              type: Type.ARRAY,
              items: {
                type: Type.INTEGER,
                nullable: true
              }
            }
          }
        },
        required: ["rows", "cols", "cells"]
      }
    }
  });

  try {
    const result = JSON.parse(response.text);
    return result as RecognizedGrid;
  } catch (e) {
    console.error("Failed to parse Gemini response:", e);
    throw new Error("Failed to process the puzzle from the image.");
  }
}
