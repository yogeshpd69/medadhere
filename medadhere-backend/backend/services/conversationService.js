// Chatbot conversation storage and management

const { db, COLLECTIONS } = require("../config/firebase");

// Collection name for storing conversations
const CONVERSATIONS_COLLECTION = "chatbot_conversations";

/**
 * Save a message to a conversation thread
 */
const addMessageToConversation = async (userId, userRole, message, reply, isAsNeeded = false) => {
  try {
    const timestamp = new Date().toISOString();
    
    // Get or create conversation for today
    const today = new Date().toISOString().split('T')[0];
    const conversationId = `${userId}_${today}`;
    
    const convRef = db.collection(CONVERSATIONS_COLLECTION).doc(conversationId);
    const convSnap = await convRef.get();
    
    if (!convSnap.exists) {
      // Create new conversation with an auto-generated title
      const title = message.length > 40 ? message.substring(0, 40) + '...' : message;
      
      await convRef.set({
        userId,
        userRole,
        title, // Save the auto-generated title
        createdAt: timestamp,
        updatedAt: timestamp,
        messages: [{
          role: "user",
          content: message,
          sentAt: timestamp,
        }, {
          role: "assistant",
          content: reply,
          sentAt: timestamp,
        }],
      });
    } else {
      // Append to existing conversation
      const conv = convSnap.data();
      await convRef.update({
        updatedAt: timestamp,
        messages: [
          ...conv.messages,
          {
            role: "user",
            content: message,
            sentAt: timestamp,
          },
          {
            role: "assistant",
            content: reply,
            sentAt: timestamp,
          },
        ],
      });
    }

    return { success: true };
  } catch (error) {
    console.error("[addMessageToConversation]", error);
    return { success: false, error: error.message };
  }
};

/**
 * Get conversation history for a user (today's or specified date)
 */
const getConversationHistory = async (userId, date = null) => {
  try {
    const targetDate = date || new Date().toISOString().split('T')[0];
    const conversationId = `${userId}_${targetDate}`;
    
    const convSnap = await db.collection(CONVERSATIONS_COLLECTION).doc(conversationId).get();
    
    if (!convSnap.exists) {
      return { history: [], found: false };
    }

    const conv = convSnap.data();
    const history = conv.messages.map(msg => ({
      role: msg.role,
      content: msg.content,
    }));

    return { history, found: true, createdAt: conv.createdAt };
  } catch (error) {
    console.error("[getConversationHistory]", error);
    return { history: [], error: error.message };
  }
};

/**
 * Get all conversations for a user
 */
const getUserAllConversations = async (userId) => {
  try {
    const snap = await db
      .collection(CONVERSATIONS_COLLECTION)
      .where("userId", "==", userId)
      .orderBy("createdAt", "desc")
      .get();

    const conversations = snap.docs.map(doc => ({
      id: doc.id,
      ...doc.data(),
      messageCount: doc.data().messages.length,
    }));

    return { conversations, count: conversations.length };
  } catch (error) {
    console.error("[getUserAllConversations]", error);
    return { conversations: [], error: error.message };
  }
};

/**
 * Delete a conversation
 */
const deleteConversation = async (conversationId) => {
  try {
    await db.collection(CONVERSATIONS_COLLECTION).doc(conversationId).delete();
    return { success: true };
  } catch (error) {
    console.error("[deleteConversation]", error);
    return { success: false, error: error.message };
  }
};

module.exports = {
  addMessageToConversation,
  getConversationHistory,
  getUserAllConversations,
  deleteConversation,
  CONVERSATIONS_COLLECTION,
};
