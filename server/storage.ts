import {
  users,
  audioFiles,
  usageTracking,
  type User,
  type UpsertUser,
  type AudioFile,
  type InsertAudioFile,
  type UsageTracking,
  type InsertUsageTracking,
} from "@shared/schema";
import { db } from "./db";
import { eq, and } from "drizzle-orm";
import bcrypt from "bcrypt";

export interface IStorage {
  // User operations for authentication system
  getUser(id: string): Promise<User | undefined>;
  upsertUser(user: UpsertUser): Promise<User>;
  updateUserStripeInfo(userId: string, stripeCustomerId: string, stripeSubscriptionId: string): Promise<User>;
  updateSubscriptionTier(userId: string, tier: string): Promise<User>;

  // First-party authentication operations
  createUserWithPassword(email: string, passwordHash: string, firstName?: string, lastName?: string): Promise<User>;
  getUserByEmail(email: string): Promise<User | undefined>;
  updatePassword(userId: string, passwordHash: string): Promise<User>;
  verifyEmail(userId: string): Promise<User>;
  setUserRole(userId: string, role: string): Promise<User>;

  // Audio file operations
  createAudioFile(audioFile: InsertAudioFile): Promise<AudioFile>;
  getAudioFile(id: string): Promise<AudioFile | undefined>;
  getUserAudioFiles(userId: string): Promise<AudioFile[]>;
  updateAudioFileStatus(id: string, status: string): Promise<AudioFile>;
  updateAudioFile(id: string, updates: Partial<AudioFile>): Promise<AudioFile>;

  // Usage tracking operations
  getOrCreateUsageTracking(userId: string, action: string, month: number, year: number): Promise<UsageTracking>;
  incrementUsage(userId: string, action: string, month: number, year: number): Promise<UsageTracking>;
}

// Helper function to remove sensitive data from user objects
function stripSensitive(user: User): User {
  const { passwordHash: _, ...userWithoutPassword } = user;
  return { ...userWithoutPassword, passwordHash: null };
}

export class DatabaseStorage implements IStorage {
  async getUser(id: string): Promise<User | undefined> {
    const [user] = await db.select().from(users).where(eq(users.id, id));
    return user || undefined;
  }

  async upsertUser(userData: UpsertUser): Promise<User> {
    const [user] = await db
      .insert(users)
      .values(userData)
      .onConflictDoUpdate({
        target: users.id,
        set: {
          ...userData,
          updatedAt: new Date(),
        },
      })
      .returning();
    return user;
  }

  async updateUserStripeInfo(userId: string, stripeCustomerId: string, stripeSubscriptionId: string): Promise<User> {
    const [user] = await db
      .update(users)
      .set({
        stripeCustomerId,
        stripeSubscriptionId,
        updatedAt: new Date(),
      })
      .where(eq(users.id, userId))
      .returning();
    return user;
  }

  async updateSubscriptionTier(userId: string, tier: string): Promise<User> {
    const [user] = await db
      .update(users)
      .set({
        subscriptionTier: tier,
        updatedAt: new Date(),
      })
      .where(eq(users.id, userId))
      .returning();
    return user;
  }

  async createAudioFile(audioFile: InsertAudioFile): Promise<AudioFile> {
    const [file] = await db
      .insert(audioFiles)
      .values(audioFile)
      .returning();
    return file;
  }

  async getAudioFile(id: string): Promise<AudioFile | undefined> {
    const [file] = await db.select().from(audioFiles).where(eq(audioFiles.id, id));
    return file || undefined;
  }

  async getUserAudioFiles(userId: string): Promise<AudioFile[]> {
    return await db.select().from(audioFiles).where(eq(audioFiles.userId, userId));
  }

  async updateAudioFileStatus(id: string, status: string): Promise<AudioFile> {
    const [file] = await db
      .update(audioFiles)
      .set({ status })
      .where(eq(audioFiles.id, id))
      .returning();
    return file;
  }

  async updateAudioFile(id: string, updates: Partial<AudioFile>): Promise<AudioFile> {
    const [file] = await db
      .update(audioFiles)
      .set(updates)
      .where(eq(audioFiles.id, id))
      .returning();
    return file;
  }

  async getOrCreateUsageTracking(userId: string, action: string, month: number, year: number): Promise<UsageTracking> {
    const [existing] = await db
      .select()
      .from(usageTracking)
      .where(
        and(
          eq(usageTracking.userId, userId),
          eq(usageTracking.action, action),
          eq(usageTracking.month, month),
          eq(usageTracking.year, year)
        )
      );

    if (existing) {
      return existing;
    }

    const [newTracking] = await db
      .insert(usageTracking)
      .values({
        userId,
        action,
        month,
        year,
        count: 0,
      })
      .returning();

    return newTracking;
  }

  async incrementUsage(userId: string, action: string, month: number, year: number): Promise<UsageTracking> {
    const tracking = await this.getOrCreateUsageTracking(userId, action, month, year);
    
    const [updated] = await db
      .update(usageTracking)
      .set({ count: (tracking.count || 0) + 1 })
      .where(eq(usageTracking.id, tracking.id))
      .returning();

    return updated;
  }

  // First-party authentication methods
  async createUserWithPassword(email: string, passwordHash: string, firstName?: string, lastName?: string): Promise<User> {
    const [user] = await db
      .insert(users)
      .values({
        email: email.toLowerCase().trim(),
        passwordHash,
        firstName: firstName || null,
        lastName: lastName || null,
        role: "user",
        subscriptionTier: "free",
      })
      .returning();
    
    return stripSensitive(user);
  }

  async getUserByEmail(email: string): Promise<User | undefined> {
    const [user] = await db.select().from(users).where(eq(users.email, email.toLowerCase().trim()));
    return user || undefined;
  }

  async updatePassword(userId: string, passwordHash: string): Promise<User> {
    const [user] = await db
      .update(users)
      .set({
        passwordHash,
        updatedAt: new Date(),
      })
      .where(eq(users.id, userId))
      .returning();
    
    return stripSensitive(user);
  }

  async verifyEmail(userId: string): Promise<User> {
    const [user] = await db
      .update(users)
      .set({
        emailVerifiedAt: new Date(),
        updatedAt: new Date(),
      })
      .where(eq(users.id, userId))
      .returning();
    
    return stripSensitive(user);
  }

  async setUserRole(userId: string, role: string): Promise<User> {
    const [user] = await db
      .update(users)
      .set({
        role,
        updatedAt: new Date(),
      })
      .where(eq(users.id, userId))
      .returning();
    
    return stripSensitive(user);
  }
}

export const storage = new DatabaseStorage();
