import { db } from "./db";
import { conversations, messages, users, notifications, adminMessages, adminBroadcast, type Conversation, type InsertConversation, type Message, type InsertMessage, type User, type InsertUser } from "@shared/schema";
import { eq, desc, sql } from "drizzle-orm";

export interface IStorage {
  getConversations(userId: number): Promise<Conversation[]>;
  getConversation(id: number): Promise<Conversation | undefined>;
  createConversation(userId: number, title: string): Promise<Conversation>;
  updateConversation(id: number, title: string): Promise<Conversation | undefined>;
  deleteConversation(id: number): Promise<void>;
  
  getMessages(conversationId: number): Promise<Message[]>;
  createMessage(conversationId: number, role: string, content: string): Promise<Message>;

  // User management
  getUser(id: number): Promise<User | undefined>;
  getUserByUsername(username: string): Promise<User | undefined>;
  createUser(user: InsertUser): Promise<User>;
  updateUser(id: number, updates: Partial<InsertUser>): Promise<User | undefined>;
  deleteUser(id: number): Promise<void>;
  getAllUsers(): Promise<User[]>;
  incrementUsage(id: number): Promise<void>;

  // Ban management
  banUser(id: number): Promise<void>;
  unbanUser(id: number): Promise<void>;
  scheduleDeletion(id: number, deleteAt: Date): Promise<void>;

  // Notifications
  getNotifications(userId: number): Promise<any[]>;
  createNotification(userId: number, content: string, type: string): Promise<void>;
  markNotificationAsRead(id: number): Promise<void>;

  // Admin messages
  getAdminMessages(): Promise<any[]>;
  createAdminMessage(fromUserId: number, content: string): Promise<void>;
  markAdminMessageAsRead(id: number): Promise<void>;

  // Admin broadcast
  getAdminBroadcast(): Promise<any>;
  setAdminBroadcast(message: string): Promise<void>;
}

export class DatabaseStorage implements IStorage {
  async getConversations(userId: number): Promise<Conversation[]> {
    return await db.select().from(conversations)
      .where(eq(conversations.userId, userId))
      .orderBy(desc(conversations.createdAt));
  }

  async getConversation(id: number): Promise<Conversation | undefined> {
    const [conversation] = await db.select().from(conversations).where(eq(conversations.id, id));
    return conversation;
  }

  async createConversation(userId: number, title: string): Promise<Conversation> {
    const [conversation] = await db.insert(conversations).values({ userId, title }).returning();
    return conversation;
  }

  async updateConversation(id: number, title: string): Promise<Conversation | undefined> {
    const [conversation] = await db.update(conversations)
      .set({ title })
      .where(eq(conversations.id, id))
      .returning();
    return conversation;
  }

  async deleteConversation(id: number): Promise<void> {
    await db.delete(conversations).where(eq(conversations.id, id));
  }

  async getMessages(conversationId: number): Promise<Message[]> {
    return await db.select().from(messages).where(eq(messages.conversationId, conversationId)).orderBy(messages.createdAt);
  }

  async createMessage(conversationId: number, role: string, content: string): Promise<Message> {
    const [message] = await db.insert(messages).values({ conversationId, role, content }).returning();
    return message;
  }

  async getUser(id: number): Promise<User | undefined> {
    const [user] = await db.select().from(users).where(eq(users.id, id));
    return user;
  }

  async getUserByUsername(username: string): Promise<User | undefined> {
    const [user] = await db.select().from(users).where(eq(users.username, username));
    return user;
  }

  async createUser(insertUser: InsertUser): Promise<User> {
    const [user] = await db.insert(users).values(insertUser).returning();
    return user;
  }

  async updateUser(id: number, updates: Partial<InsertUser>): Promise<User | undefined> {
    const [updated] = await db.update(users).set(updates).where(eq(users.id, id)).returning();
    return updated;
  }

  async deleteUser(id: number): Promise<void> {
    await db.delete(users).where(eq(users.id, id));
  }

  async getAllUsers(): Promise<User[]> {
    return await db.select().from(users).orderBy(desc(users.lastActive));
  }

  async incrementUsage(id: number): Promise<void> {
    await db.update(users)
      .set({ usedToday: sql`${users.usedToday} + 1` })
      .where(eq(users.id, id));
  }

  // Ban management
  async banUser(id: number): Promise<void> {
    await db.update(users)
      .set({ isBanned: true, bannedAt: new Date() })
      .where(eq(users.id, id));
  }

  async unbanUser(id: number): Promise<void> {
    await db.update(users)
      .set({ isBanned: false, bannedAt: null })
      .where(eq(users.id, id));
  }

  async scheduleDeletion(id: number, deleteAt: Date): Promise<void> {
    await db.update(users)
      .set({ scheduledDeleteAt: deleteAt })
      .where(eq(users.id, id));
  }

  // Notifications
  async getNotifications(userId: number): Promise<any[]> {
    return db.select().from(notifications)
      .where(eq(notifications.userId, userId))
      .orderBy(desc(notifications.createdAt));
  }

  async createNotification(userId: number, content: string, type: string): Promise<void> {
    await db.insert(notifications).values({ userId, content, type });
  }

  async markNotificationAsRead(id: number): Promise<void> {
    await db.update(notifications).set({ read: true }).where(eq(notifications.id, id));
  }

  // Admin messages
  async getAdminMessages(): Promise<any[]> {
    return db.select().from(adminMessages)
      .orderBy(desc(adminMessages.createdAt));
  }

  async createAdminMessage(fromUserId: number, content: string): Promise<void> {
    await db.insert(adminMessages).values({ fromUserId, content });
  }

  async markAdminMessageAsRead(id: number): Promise<void> {
    await db.update(adminMessages).set({ read: true }).where(eq(adminMessages.id, id));
  }

  // Admin broadcast
  async getAdminBroadcast(): Promise<any> {
    const [broadcast] = await db.select().from(adminBroadcast).limit(1);
    return broadcast;
  }

  async setAdminBroadcast(message: string): Promise<void> {
    const existing = await this.getAdminBroadcast();
    if (existing) {
      await db.update(adminBroadcast)
        .set({ message, updatedAt: new Date() })
        .where(eq(adminBroadcast.id, existing.id));
    } else {
      await db.insert(adminBroadcast).values({ message });
    }
  }
}

export const storage = new DatabaseStorage();
