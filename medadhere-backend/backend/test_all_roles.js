require("dotenv").config();
const { askHealthChatbot } = require("./services/chatbotService");

async function runTests() {
  console.log("=== CHATBOT ROLE TESTS ===");
  console.log("GEMINI_API_KEY ok:", !!process.env.GEMINI_API_KEY);
  console.log("Key prefix:", process.env.GEMINI_API_KEY ? process.env.GEMINI_API_KEY.substring(0, 8) + '...' : 'none');
  
  const testQuestion = "What is paracetamol?";
  
  const roles = ["patient", "nurse", "doctor"];
  
  for (const role of roles) {
    console.log(`\n--- Testing ${role.toUpperCase()} role ---`);
    console.log(`Question: ${testQuestion}`);
    
    try {
      const timeoutPromise = new Promise((_, reject) => 
        setTimeout(() => reject(new Error("Timeout after 15 seconds")), 15000)
      );
      
      const apiPromise = askHealthChatbot(testQuestion, [], role);
      
      const result = await Promise.race([apiPromise, timeoutPromise]);
      
      if (result.disabled) {
        console.log(`❌ DISABLED for ${role}: ${result.reply}`);
      } else {
        console.log(`✅ SUCCESS for ${role}:`);
        console.log(`Reply: ${result.reply.substring(0, 250)}...`);
      }
    } catch (e) {
      console.log(`❌ ERROR for ${role}: ${e.message}`);
    }
  }
  
  console.log("\n=== TESTS COMPLETE ===");
  process.exit(0);
}

runTests();
