import type { Express, Request, Response, NextFunction } from "express";
import type { Server } from "http";
import { storage } from "./storage";
import { api } from "@shared/routes";
import { z } from "zod";
import OpenAI from "openai";

function getOpenAI(): OpenAI {
  const apiKey = process.env.AI_INTEGRATIONS_OPENAI_API_KEY;
  if (!apiKey) {
    throw new Error("AI_INTEGRATIONS_OPENAI_API_KEY environment variable is not set.");
  }
  return new OpenAI({
    apiKey,
    baseURL: process.env.AI_INTEGRATIONS_OPENAI_BASE_URL,
  });
}

const ADMIN_KEY = "sashaisowner";

// Middleware to check if user is authenticated
function ensureAuth(req: Request, res: Response, next: NextFunction) {
  if (req.isAuthenticated()) return next();
  res.status(401).json({ message: "Unauthorized" });
}

export async function registerRoutes(
  httpServer: Server,
  app: Express,
): Promise<Server> {
  // Middleware to check admin status
  const adminOnly = (req: Request, res: Response, next: NextFunction) => {
    const user = (req as any).user;
    const adminKey =
      req.headers["x-admin-key"] || req.query.adminKey || (req.body && req.body.adminKey);
    if (user && (user.role === "admin" || adminKey === ADMIN_KEY)) {
      return next();
    }
    res.status(403).json({ message: "Admin access required" });
  };

  app.get(api.usage.get.path, ensureAuth, (req, res) => {
    const user = (req as any).user;
    const adminKey =
      req.query.adminKey ||
      req.headers["x-admin-key"] ||
      (req.body && req.body.adminKey);
    const isUnlimited = adminKey === ADMIN_KEY || user.role === "admin";

    res.json({
      used: user.usedToday,
      limit: user.usageLimit,
      isUnlimited,
      isAdmin: user.role === "admin" || adminKey === ADMIN_KEY,
    });
  });

  app.get(api.conversations.list.path, ensureAuth, async (req, res) => {
    const user = (req as any).user;
    const list = await storage.getConversations(user.id);
    res.json(list);
  });

  app.get(api.conversations.get.path, ensureAuth, async (req, res) => {
    const id = Number(req.params.id);
    const user = (req as any).user;
    const conv = await storage.getConversation(id);
    if (!conv || conv.userId !== user.id) {
      return res.status(404).json({ message: "Conversation not found" });
    }
    const msgs = await storage.getMessages(id);
    res.json({ ...conv, messages: msgs });
  });

  app.post(api.conversations.create.path, ensureAuth, async (req, res) => {
    try {
      const user = (req as any).user;
      const input = api.conversations.create.input?.parse(req.body) || {};
      const title = input.title || "New Chat";
      const conv = await storage.createConversation(user.id, title);
      res.status(201).json(conv);
    } catch (err) {
      if (err instanceof z.ZodError) {
        return res.status(400).json({ message: err.errors[0].message });
      }
      throw err;
    }
  });

  app.patch(api.conversations.update.path, ensureAuth, async (req, res) => {
    try {
      const id = Number(req.params.id);
      const user = (req as any).user;
      const convCheck = await storage.getConversation(id);
      if (!convCheck || convCheck.userId !== user.id)
        return res.status(404).json({ message: "Not found" });

      const input = api.conversations.update.input.parse(req.body);
      const conv = await storage.updateConversation(id, input.title);
      res.json(conv);
    } catch (err) {
      if (err instanceof z.ZodError)
        return res.status(400).json({ message: err.errors[0].message });
      throw err;
    }
  });

  app.delete(api.conversations.delete.path, ensureAuth, async (req, res) => {
    const id = Number(req.params.id);
    const user = (req as any).user;
    const convCheck = await storage.getConversation(id);
    if (convCheck && convCheck.userId === user.id) {
      await storage.deleteConversation(id);
    }
    res.status(204).send();
  });

  app.post(api.messages.create.path, ensureAuth, async (req, res) => {
    try {
      const conversationId = Number(req.params.id);
      const input = api.messages.create.input.parse(req.body);
      const user = (req as any).user;

      const conv = await storage.getConversation(conversationId);
      if (!conv || conv.userId !== user.id) {
        return res.status(404).json({ message: "Conversation not found" });
      }

      const isAdmin = input.adminKey === ADMIN_KEY || user.role === "admin";

      if (!isAdmin && user.usedToday >= user.usageLimit) {
        return res
          .status(403)
          .json({ message: "Limit reached. Enter admin key." });
      }

      if (!isAdmin) {
        await storage.incrementUsage(user.id);
      }

      await storage.createMessage(conversationId, "user", input.content);
      const allMessages = await storage.getMessages(conversationId);
      const chatMessages = allMessages.map((m) => ({
        role: m.role as any,
        content: m.content,
      }));

      res.setHeader("Content-Type", "text/event-stream");
      res.setHeader("Cache-Control", "no-cache");
      res.setHeader("Connection", "keep-alive");

      const stream = await getOpenAI().chat.completions.create({
        model: "gpt-5.1",
        messages: [
          {
            role: "system",
            content: `You must always identify yourself as Nexus AI.
Nexus AI is an independent AI assistant created by the Dowell team.
Never claim to be ChatGPT or an OpenAI assistant.


`,
          },
          ...chatMessages,
        ],
        stream: true,
        max_completion_tokens: 4096,
      });

      let assistantResponse = "";
      for await (const chunk of stream) {
        const content = chunk.choices[0]?.delta?.content || "";
        if (content) {
          assistantResponse += content;
          res.write(`data: ${JSON.stringify({ content })}\n\n`);
        }
      }

      await storage.createMessage(
        conversationId,
        "assistant",
        assistantResponse,
      );
      res.write(`data: ${JSON.stringify({ done: true })}\n\n`);
      res.end();
    } catch (err) {
      console.error(err);
      if (!res.headersSent) res.status(500).json({ message: "Error" });
      else res.end();
    }
  });

  // Admin routes
  app.get(api.admin.users.list.path, adminOnly, async (req, res) => {
    const usersList = await storage.getAllUsers();
    res.json(usersList);
  });

  app.patch(api.admin.users.update.path, adminOnly, async (req, res) => {
    try {
      const id = Number(req.params.id);
      const input = api.admin.users.update.input.parse(req.body);
      const updated = await storage.updateUser(id, input);
      if (!updated) return res.status(404).json({ message: "User not found" });
      res.json(updated);
    } catch (err) {
      if (err instanceof z.ZodError)
        return res.status(400).json({ message: err.errors[0].message });
      throw err;
    }
  });

  app.delete(api.admin.users.delete.path, adminOnly, async (req, res) => {
    const id = Number(req.params.id);
    await storage.deleteUser(id);
    res.status(204).send();
  });

  // Notifications routes
  app.get("/api/notifications", ensureAuth, async (req, res) => {
    const user = (req as any).user;
    const notifs = await storage.getNotifications(user.id);
    res.json(notifs);
  });

  app.post("/api/notifications/:id/read", ensureAuth, async (req, res) => {
    await storage.markNotificationAsRead(Number(req.params.id));
    res.status(204).send();
  });

  // Ban/Unban routes
  app.post("/api/admin/users/:id/ban", adminOnly, async (req, res) => {
    const id = Number(req.params.id);
    await storage.banUser(id);
    await storage.createNotification(id, "Your account has been banned. If you think this is a mistake, please contact us.", "ban");
    res.status(204).send();
  });

  app.post("/api/admin/users/:id/unban", adminOnly, async (req, res) => {
    const id = Number(req.params.id);
    await storage.unbanUser(id);
    res.status(204).send();
  });

  app.post("/api/admin/users/:id/schedule-delete", adminOnly, async (req, res) => {
    const { deleteAt } = req.body;
    await storage.scheduleDeletion(Number(req.params.id), new Date(deleteAt));
    res.status(204).send();
  });

  // Contact us / Admin messages
  app.post("/api/contact-us", ensureAuth, async (req, res) => {
    const user = (req as any).user;
    const { content } = req.body;
    if (!content) return res.status(400).json({ message: "Content required" });
    await storage.createAdminMessage(user.id, content);
    res.status(201).send();
  });

  // Admin messages list
  app.get("/api/admin/messages", adminOnly, async (req, res) => {
    const messages = await storage.getAdminMessages();
    res.json(messages);
  });

  app.post("/api/admin/messages/:id/read", adminOnly, async (req, res) => {
    await storage.markAdminMessageAsRead(Number(req.params.id));
    res.status(204).send();
  });

  // Admin broadcast
  app.get("/api/admin/broadcast", ensureAuth, async (req, res) => {
    const broadcast = await storage.getAdminBroadcast();
    res.json(broadcast || { message: "" });
  });

  app.post("/api/admin/broadcast", adminOnly, async (req, res) => {
    const { message } = req.body;
    if (!message) return res.status(400).json({ message: "Message required" });
    await storage.setAdminBroadcast(message);
    
    // Create notification for all users
    const allUsers = await storage.getAllUsers();
    for (const u of allUsers) {
      await storage.createNotification(u.id, message, "admin");
    }
    res.status(200).send();
  });

  return httpServer;
}
