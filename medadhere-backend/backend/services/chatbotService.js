const { GoogleGenerativeAI } = require("@google/generative-ai");

// Initialize Gemini with API Key from environment
const GEMINI_KEY = process.env.GEMINI_API_KEY;
let genAI = null;
let model = null;

const SYSTEM_PROMPT = `
You are a helpful health information assistant for a hospital medication adherence app used in Nepal.
Your role is to help patients and their guardians understand:
- Medical/clinical terms they see in their reports (e.g., "What is hemoglobin?")
- General information about medications (e.g., "What is Metformin used for?")
- General health concepts in simple language

STRICT RULES:
1. NEVER provide a diagnosis or say "you have X disease."
2. NEVER recommend a specific medication dose or tell the user to stop/start a medicine.
3. ALWAYS add a disclaimer that your answer is for general awareness only.
4. Keep answers SHORT, simple, and easy to understand.
5. If the user writes in Nepali, respond in Nepali. If in English, respond in English.
6. If a question is outside your scope (diagnosis, emergency, personal advice), 
   say: "Please consult your doctor or nurse for this question."
`;

if (GEMINI_KEY && GEMINI_KEY !== "your_gemini_api_key_here") {
  genAI = new GoogleGenerativeAI(GEMINI_KEY);
  model = genAI.getGenerativeModel({ 
    model: "gemini-1.5-flash",
    systemInstruction: SYSTEM_PROMPT 
  });
  console.log(`Gemini AI Assistant initialized with gemini-1.5-flash`);
} else {
  console.warn("GEMINI_API_KEY is missing or using placeholder in .env. AI Assistant will be disabled.");
}

/**
 * askHealthChatbot
 * Sends user message to Gemini and returns the response text.
 * conversationHistory: array of {role, content} for multi-turn
 */
const askHealthChatbot = async (userMessage, conversationHistory = []) => {
  if (!model) {
    return {
      reply: "The AI Assistant is currently disabled. Please contact the administrator to provide a valid Gemini API Key.",
      updatedHistory: [
        ...conversationHistory,
        { role: "user", content: userMessage },
        { role: "assistant", content: "AI Assistant is disabled." },
      ],
      disabled: true
    };
  }

  // Map our role format to Gemini format (user -> user, assistant -> model)
  const history = conversationHistory.map(entry => ({
    role: entry.role === "assistant" ? "model" : "user",
    parts: [{ text: entry.content }],
  }));

  const chat = model.startChat({
    history: history,
  });

  try {
    const result = await chat.sendMessage(userMessage);
    const replyText = result.response.text();

    return {
      reply: replyText,
      updatedHistory: [
        ...conversationHistory,
        { role: "user", content: userMessage },
        { role: "assistant", content: replyText },
      ],
    };
  } catch (err) {
    console.error("[chatbotService] Error in sendMessage:", err);
    throw err;
  }
};

module.exports = { askHealthChatbot };
