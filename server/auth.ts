import passport from "passport";
import session from "express-session";
import type { Express, RequestHandler } from "express";
import connectPg from "connect-pg-simple";
import bcrypt from "bcrypt";
import { storage } from "./storage";
import type { User } from "@shared/schema";

// Session configuration for email/password authentication
export function getSession() {
  const sessionTtl = 7 * 24 * 60 * 60 * 1000; // 1 week
  const pgStore = connectPg(session);
  const sessionStore = new pgStore({
    conString: process.env.DATABASE_URL,
    createTableIfMissing: false,
    ttl: sessionTtl,
    tableName: "sessions",
  });
  return session({
    secret: process.env.SESSION_SECRET!,
    store: sessionStore,
    resave: false,
    saveUninitialized: false,
    cookie: {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      maxAge: sessionTtl,
    },
  });
}

// Password hashing utilities
export const hashPassword = async (password: string): Promise<string> => {
  return bcrypt.hash(password, 12);
};

export const verifyPassword = async (password: string, hash: string): Promise<boolean> => {
  return bcrypt.compare(password, hash);
};

// Types are defined in server/types.d.ts

// Session-based authentication setup
export async function setupAuth(app: Express) {
  app.set("trust proxy", 1);
  app.use(getSession());
  
  // Simple session serialization for user ID only
  app.use(async (req, res, next) => {
    // Add session-based user restoration
    if (req.session && (req.session as any).userId && !req.user) {
      try {
        const user = await storage.getUser((req.session as any).userId);
        if (user) {
          req.user = user;
        }
      } catch (error) {
        console.error("Session restoration error:", error);
        // Clear invalid session
        req.session.destroy(() => {});
      }
    }
    next();
  });
}

// Authentication middleware
export const isAuthenticated: RequestHandler = async (req, res, next) => {
  if (!req.user || !req.session || !(req.session as any).userId) {
    return res.status(401).json({ message: "Unauthorized" });
  }
  
  // Verify user still exists and session is valid
  try {
    const user = await storage.getUser((req.session as any).userId);
    if (!user) {
      // User was deleted, clear session
      req.session.destroy(() => {});
      return res.status(401).json({ message: "Unauthorized" });
    }
    
    req.user = user;
    next();
  } catch (error) {
    console.error("Auth middleware error:", error);
    res.status(401).json({ message: "Unauthorized" });
  }
};

// Optional authentication middleware (doesn't fail if not authenticated)
export const optionalAuth: RequestHandler = async (req, res, next) => {
  if (req.session && (req.session as any).userId && !req.user) {
    try {
      const user = await storage.getUser((req.session as any).userId);
      if (user) {
        req.user = user;
      }
    } catch (error) {
      console.error("Optional auth error:", error);
    }
  }
  next();
};

// Utility to log in a user (set session)
export const loginUser = (req: any, user: User) => {
  req.session.userId = user.id;
  req.user = user;
};

// Utility to log out a user (destroy session)
export const logoutUser = (req: any): Promise<void> => {
  return new Promise((resolve, reject) => {
    req.session.destroy((err: any) => {
      if (err) {
        reject(err);
      } else {
        req.user = undefined;
        resolve();
      }
    });
  });
};