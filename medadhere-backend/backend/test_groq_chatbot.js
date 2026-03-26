require("dotenv").config();
const { askHealthChatbot } = require("./services/chatbotService");
const { addMessageToConversation, getConversationHistory } = require("./services/conversationService");

async function runTest() {
  console.log("--- Starting Groq Chatbot Test ---");
  const testUserId = "test_user_123";
  const userRole = "patient";
  const message = "Hi, what does hemoglobin mean in my blood report?";
  
  try {
    console.log(`\n1. Sending message to Chatbot: "${message}"`);
    const { reply, updatedHistory, disabled } = await askHealthChatbot(message, [], userRole);
    
    if (disabled) {
      console.log("Chatbot is disabled!");
      return;
    }
    
    console.log(`\n2. Received Reply:\n${reply}`);
    console.log(`\n3. Updated History Length: ${updatedHistory.length}`);
    
    console.log("\n4. Saving to Firebase...");
    const saveResult = await addMessageToConversation(testUserId, userRole, message, reply);
    console.log("Save Result:", saveResult);
    
    console.log("\n5. Fetching History from Firebase...");
    const historyResult = await getConversationHistory(testUserId);
    console.log(`Found history: ${historyResult.found}, Messages count: ${historyResult.history.length}`);
    
    if (historyResult.found && historyResult.history.length > 0) {
      console.log("Most recent message in DB:", historyResult.history[historyResult.history.length - 1]);
    }

    console.log("\n--- Test Completed Successfully ---");
    process.exit(0);
  } catch (error) {
    console.error("Test failed:", error);
    process.exit(1);
  }
}

runTest();
