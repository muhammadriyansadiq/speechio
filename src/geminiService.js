// ============================================================
// geminiService.js - Gemini API ka sara kaam yahan hota hai
// ============================================================

// .env file se API key aur model uthao
// import.meta.env = Vite ka tarika .env padhne ka
const API_KEY = import.meta.env.VITE_GEMINI_API_KEY;
const MODEL = import.meta.env.VITE_GEMINI_MODEL || "gemini-2.5-flash-lite";

// API ka URL
const API_URL = `https://generativelanguage.googleapis.com/v1beta/models/${MODEL}:generateContent?key=${API_KEY}`;
console.log("testing....", API_URL)
/**
 * Gemini API ko call karo
 * @param {Array} history - Poori chat history [{role, parts}]
 * @returns {string} - AI ka jawab
 */
export async function askGemini(history) {
  // Pehle check karo ke API key hai ya nahi
  if (!API_KEY || API_KEY === "your_api_key_here") {
    throw new Error(".env file mein VITE_GEMINI_API_KEY set karein!");
  }

  // Request body - Gemini API ka format
  const body = {
    contents: history,
    generationConfig: {
      temperature: 0.7,      // Creativity: 0 (robotic) se 1 (creative) tak
      maxOutputTokens: 1024, // Response kitna lamba ho
    },
  };

  // HTTP POST request Google ko bhejte hain
  const response = await fetch(API_URL, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body), // JavaScript object → JSON string
  });

  // Agar error aaya (wrong key, quota khatam, etc.)
  if (!response.ok) {
    const err = await response.json();
    throw new Error(err.error?.message || `Server error: ${response.status}`);
  }

  // Response parse karo
  const data = await response.json();

  // Gemini ki deeply nested response se text nikaalo
  const text = data.candidates?.[0]?.content?.parts?.[0]?.text;
  if (!text) throw new Error("Gemini ne khaali jawab diya!");

  return text;
}

// Model ka naam export karo (Header mein dikhane ke liye)
export const modelName = MODEL;
