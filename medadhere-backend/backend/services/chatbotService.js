const Anthropic = require("@anthropic-ai/sdk");

const client = new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY });

// ─────────────────────────────────────────────────────────────
// SYSTEM PROMPT
// The chatbot only explains clinical/medicine terms at a
// general awareness level. It does NOT diagnose or prescribe.
// Responds in the language the user writes in (en or ne).
// ─────────────────────────────────────────────────────────────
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

// ─────────────────────────────────────────────────────────────
// askHealthChatbot
// Sends user message to Claude and returns the response text.
// conversationHistory: array of {role, content} for multi-turn
// ─────────────────────────────────────────────────────────────
const askHealthChatbot = async (userMessage, conversationHistory = []) => {
  // Build messages: prior turns + new user message
  const messages = [
    ...conversationHistory,
    { role: "user", content: userMessage },
  ];

  const response = await client.messages.create({
    model: "claude-sonnet-4-20250514",
    max_tokens: 600,
    system: SYSTEM_PROMPT,
    messages,
  });

  const replyText = response.content
    .filter((block) => block.type === "text")
    .map((block) => block.text)
    .join("\n");

  return {
    reply: replyText,
    // Return updated history so Flutter app can send it back next turn
    updatedHistory: [
      ...messages,
      { role: "assistant", content: replyText },
    ],
  };
};

module.exports = { askHealthChatbot };

