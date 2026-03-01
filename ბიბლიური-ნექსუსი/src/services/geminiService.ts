import { GoogleGenAI, Type } from "@google/genai";

const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY || "" });

export interface BiblicalCharacter {
  name: string;
  meaning: string;
  description: string;
  relationships: {
    target: string;
    type: string;
    description: string;
  }[];
  tags: string[];
}

export interface RelationshipInsight {
  characterA: string;
  characterB: string;
  connectionType: string;
  theologicalSignificance: string;
  historicalContext: string;
}

export async function searchCharacter(query: string): Promise<BiblicalCharacter | null> {
  const response = await ai.models.generateContent({
    model: "gemini-3-flash-preview",
    contents: `მოძებნე ბიბლიური პერსონაჟი: "${query}". მოგვაწოდე დეტალური ინფორმაცია ქართულ ენაზე JSON ფორმატში.`,
    config: {
      responseMimeType: "application/json",
      systemInstruction: "შენ ხარ ბიბლიის ექსპერტი. ყველა პასუხი უნდა იყოს ქართულ ენაზე.",
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          name: { type: Type.STRING, description: "პერსონაჟის სახელი ქართულად" },
          meaning: { type: Type.STRING, description: "სახელის ეტიმოლოგიური მნიშვნელობა ქართულად" },
          description: { type: Type.STRING, description: "მოკლე ბიოგრაფია ქართულად" },
          relationships: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                target: { type: Type.STRING, description: "დაკავშირებული პერსონაჟის სახელი ქართულად" },
                type: { type: Type.STRING, description: "მაგ., მამა, შვილი, მოწაფე, მოწინააღმდეგე" },
                description: { type: Type.STRING, description: "კავშირის აღწერა ქართულად" }
              },
              required: ["target", "type", "description"]
            }
          },
          tags: { type: Type.ARRAY, items: { type: Type.STRING } }
        },
        required: ["name", "meaning", "description", "relationships", "tags"]
      }
    }
  });

  try {
    return JSON.parse(response.text || "null");
  } catch (e) {
    console.error("Failed to parse character data", e);
    return null;
  }
}

export async function getRelationshipInsight(charA: string, charB: string): Promise<RelationshipInsight | null> {
  const response = await ai.models.generateContent({
    model: "gemini-3-flash-preview",
    contents: `გააანალიზე კავშირი ${charA}-სა და ${charB}-ს შორის ბიბლიაში. მოგვაწოდე ღრმა ნეირონული სტილის ანალიზი ქართულ ენაზე.`,
    config: {
      responseMimeType: "application/json",
      systemInstruction: "შენ ხარ ბიბლიის ექსპერტი. ყველა პასუხი უნდა იყოს ქართულ ენაზე.",
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          characterA: { type: Type.STRING },
          characterB: { type: Type.STRING },
          connectionType: { type: Type.STRING, description: "კავშირის ტიპი ქართულად" },
          theologicalSignificance: { type: Type.STRING, description: "თეოლოგიური მნიშვნელობა ქართულად" },
          historicalContext: { type: Type.STRING, description: "ისტორიული კონტექსტი ქართულად" }
        },
        required: ["characterA", "characterB", "connectionType", "theologicalSignificance", "historicalContext"]
      }
    }
  });

  try {
    return JSON.parse(response.text || "null");
  } catch (e) {
    console.error("Failed to parse insight data", e);
    return null;
  }
}

export async function getThesaurusSuggestions(query: string): Promise<string[]> {
  const response = await ai.models.generateContent({
    model: "gemini-3-flash-preview",
    contents: `მოგვაწოდე 5 ბიბლიური სახელი, რომელიც კონტექსტურად დაკავშირებულია "${query}"-თან. დააბრუნე მხოლოდ სახელების მასივი ქართულად.`,
    config: {
      responseMimeType: "application/json",
      systemInstruction: "შენ ხარ ბიბლიის ექსპერტი. ყველა პასუხი უნდა იყოს ქართულ ენაზე.",
      responseSchema: {
        type: Type.ARRAY,
        items: { type: Type.STRING }
      }
    }
  });

  try {
    return JSON.parse(response.text || "[]");
  } catch (e) {
    return [];
  }
}
