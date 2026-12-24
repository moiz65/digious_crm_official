// Backend/sockets/chatSocket.js
const ChatModel = require("../models/chatModel");
const pool = require("../config/database");
const { notify, room } = require("../services/notify");

const onlineUsers = new Map();
const userSockets = new Map();

const toKey = (id) => String(id);

async function resolveSenderName(userId, fallbackName) {
  if (fallbackName) return fallbackName;
  try {
    const [emp] = await pool.query(
      `SELECT name FROM employee_onboarding WHERE id = ? LIMIT 1`,
      [userId],
    );
    if (emp[0]?.name) return emp[0].name;
  } catch (err) {
    console.warn("resolveSenderName error:", err.message);
  }
  return "User";
}

module.exports = (io) => {
  io.on("connection", (socket) => {
    const userId = socket.userId;
    const userKey = toKey(userId);
    console.log(`✅ User ${userId} connected`);

    // One room per user, so every open tab and device receives their events.
    socket.join(room(userKey));
    onlineUsers.set(userKey, room(userKey));
    userSockets.set(socket.id, userId);

    // Send online users list to new user (numeric where possible)
    const onlineUserIds = Array.from(onlineUsers.keys()).map((id) =>
      Number.isNaN(Number(id)) ? id : Number(id),
    );
    io.to(socket.id).emit("online_users", onlineUserIds);

    // Broadcast user online to others
    socket.broadcast.emit("user_online", { userId, online: true });

    const notifyChat = (to, senderName, text) =>
      notify({
        to,
        type: "chat",
        title: `New message from ${senderName}`,
        body: text,
        actorId: userId,
        dedupe: `chat:${userId}`,
        refresh: true,
      }).catch((err) => console.warn("chat notification:", err.message));

    // ============================================================
    // SEND MESSAGE - Real-time with conversation update
    // ============================================================
    socket.on("send_message", async (data, callback) => {
      try {
        const { to, message, type = "text", from_name } = data;

        if (!to || !message) {
          return callback({ success: false, error: "Missing required fields" });
        }

        const senderName = await resolveSenderName(userId, from_name || socket.userName);

        const messageId = await ChatModel.saveMessage(
          userId,
          to,
          message,
          type,
        );
        await ChatModel.updateConversation(userId, to, message, userId);

        const messages = await ChatModel.getMessages(userId, to, 1, 0);
        const messageData = messages[0];
        messageData.from_user_name = senderName;
        messageData.sender_id = userId;

        // ✅ Send to recipient if online
        const recipientSocketId = onlineUsers.get(toKey(to));
        if (recipientSocketId) {
          console.log(
            `📤 Sending message to recipient ${to}, socket: ${recipientSocketId}`,
          );
          io.to(recipientSocketId).emit("new_message", messageData);
        } else {
          console.log(`⚠️ Recipient ${to} is offline, message saved for later`);
        }

        // ✅ Also send back to sender for confirmation
        io.to(socket.id).emit("message_sent", messageData);

        // ✅ Update conversations for both users
        const senderConversations = await ChatModel.getConversations(userId);
        io.to(socket.id).emit("conversations_update", senderConversations);

        if (recipientSocketId) {
          const recipientConversations = await ChatModel.getConversations(to);
          io.to(recipientSocketId).emit(
            "conversations_update",
            recipientConversations,
          );
        }

        callback({ success: true, data: messageData });
        notifyChat(to, senderName, message);
      } catch (error) {
        console.error("Send message error:", error);
        callback({ success: false, error: error.message });
      }
    });

    // ============================================================
    // SEND FILE
    // ============================================================
    socket.on("send_file", async (fileData, callback) => {
      try {
        const { to, fileName, fileSize, fileType, fileBuffer } = fileData;

        if (!to || !fileBuffer) {
          return callback({ success: false, error: "Missing required fields" });
        }

        const senderName = await resolveSenderName(userId, socket.userName);

        // Save file
        const uniqueFileName = `${Date.now()}-${Math.round(Math.random() * 1e9)}-${fileName}`;
        const fs = require("fs");
        const path = require("path");
        const uploadDir = path.join(__dirname, "../uploads/chat");

        if (!fs.existsSync(uploadDir)) {
          fs.mkdirSync(uploadDir, { recursive: true });
        }

        const filePath = path.join(uploadDir, uniqueFileName);
        const buffer = Buffer.from(fileBuffer);
        fs.writeFileSync(filePath, buffer);

        const fileUrl = `/uploads/chat/${uniqueFileName}`;
        const fileDataObj = {
          url: fileUrl,
          name: fileName,
          size: fileSize,
          type: fileType,
        };

        const messageId = await ChatModel.saveMessage(
          userId,
          to,
          `📎 ${fileName}`,
          "file",
          fileDataObj,
        );
        await ChatModel.updateConversation(
          userId,
          to,
          `📎 ${fileName}`,
          userId,
        );

        const messages = await ChatModel.getMessages(userId, to, 1, 0);
        const messageData = messages[0];
        messageData.from_user_name = senderName;

        const recipientSocketId = onlineUsers.get(toKey(to));
        if (recipientSocketId) {
          io.to(recipientSocketId).emit("new_file", messageData);
        }

        callback({ success: true, data: messageData });
        notifyChat(to, senderName, `Sent a file: ${fileName}`);

        // Update conversations
        const conversations = await ChatModel.getConversations(userId);
        io.to(socket.id).emit("conversations_update", conversations);

        if (recipientSocketId) {
          const recipientConversations = await ChatModel.getConversations(to);
          io.to(recipientSocketId).emit(
            "conversations_update",
            recipientConversations,
          );
        }
      } catch (error) {
        console.error("Send file error:", error);
        callback({ success: false, error: error.message });
      }
    });

    // ============================================================
    // MARK AS READ - Real-time
    // ============================================================
    socket.on("mark_read", async (data) => {
      try {
        const { fromUserId } = data;

        console.log(
          `📖 User ${userId} marked messages from ${fromUserId} as read`,
        );

        // Update database
        const updatedCount = await ChatModel.markAsRead(fromUserId, userId);
        await pool
          .query("UPDATE notifications SET is_read = 1 WHERE recipient_id = ? AND dedupe_key = ? AND is_read = 0", [
            userId,
            `chat:${fromUserId}`,
          ])
          .then(([r]) => r.affectedRows && io.to(room(userKey)).emit("notifications_changed"))
          .catch((err) => console.warn("chat notification read:", err.message));
        console.log(`✅ Updated ${updatedCount} messages as read`);

        // Get updated unread count for current user
        const unreadCount = await ChatModel.getUnreadCount(userId);
        io.to(socket.id).emit("unread_count_update", { count: unreadCount });

        // Get updated conversations for current user
        const conversations = await ChatModel.getConversations(userId);
        io.to(socket.id).emit("conversations_update", conversations);

        // Notify sender that messages are read
        const senderSocketId = onlineUsers.get(toKey(fromUserId));
        if (senderSocketId) {
          io.to(senderSocketId).emit("messages_read", {
            by: userId,
            from: fromUserId,
          });

          // Also update sender's conversations
          const senderConversations = await ChatModel.getConversations(
            fromUserId,
          );
          io.to(senderSocketId).emit(
            "conversations_update",
            senderConversations,
          );
        }
      } catch (error) {
        console.error("Mark read error:", error);
      }
    });

    // ============================================================
    // TYPING INDICATOR
    // ============================================================
    socket.on("typing", (data) => {
      const { to, isTyping } = data;
      const recipientSocketId = onlineUsers.get(toKey(to));
      if (recipientSocketId) {
        io.to(recipientSocketId).emit("user_typing", {
          from: userId,
          isTyping,
        });
      }
    });

    // ============================================================
    // DELETE MESSAGE
    // ============================================================
    socket.on("delete_message", async (data) => {
      try {
        const { messageId } = data;

        const [messages] = await pool.query(
          `SELECT from_user, to_user FROM chat_messages WHERE id = ?`,
          [messageId],
        );

        if (messages.length > 0) {
          const message = messages[0];
          const deleted = await ChatModel.deleteMessage(messageId, userId);

          if (deleted) {
            const otherUser =
              String(message.from_user) === userKey
                ? message.to_user
                : message.from_user;
            const recipientSocketId = onlineUsers.get(toKey(otherUser));
            if (recipientSocketId) {
              io.to(recipientSocketId).emit("message_deleted", { messageId });
            }
            io.to(socket.id).emit("message_deleted", { messageId });
          }
        }
      } catch (error) {
        console.error("Delete message error:", error);
      }
    });

    // ============================================================
    // DISCONNECT
    // ============================================================
    socket.on("disconnect", () => {
      console.log(`❌ User ${userId} disconnected`);
      userSockets.delete(socket.id);
      if (io.sockets.adapter.rooms.has(room(userKey))) return; // another tab is still open
      onlineUsers.delete(userKey);
      socket.broadcast.emit("user_offline", { userId, online: false });
    });
  });

  return { onlineUsers, userSockets };
};
