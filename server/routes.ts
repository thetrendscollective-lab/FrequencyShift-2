import type { Express } from "express";
import { createServer, type Server } from "http";
import { storage } from "./storage";
import { setupAuth, isAuthenticated, hashPassword, verifyPassword, loginUser, logoutUser } from "./auth";
import rateLimit from "express-rate-limit";
import { userRegistrationSchema, userLoginSchema, type User } from "@shared/schema";
import {
  ObjectStorageService,
  ObjectNotFoundError,
} from "./objectStorage";
import { ObjectPermission } from "./objectAcl";
import { AudioProcessor } from "./audioProcessing";
import Stripe from "stripe";

if (!process.env.STRIPE_SECRET_KEY) {
  throw new Error('Missing required Stripe secret: STRIPE_SECRET_KEY');
}
const stripe = new Stripe(process.env.STRIPE_SECRET_KEY, {
  apiVersion: "2025-08-27.basil",
});

export async function registerRoutes(app: Express): Promise<Server> {
  // Auth middleware
  await setupAuth(app);

  // Rate limiting for auth endpoints
  const authLimiter = rateLimit({
    windowMs: 15 * 60 * 1000, // 15 minutes
    max: 5, // 5 attempts per window
    message: { error: "Too many authentication attempts, please try again later." },
    standardHeaders: true,
    legacyHeaders: false,
  });

  // Auth routes
  app.post('/api/auth/register', authLimiter, async (req, res) => {
    try {
      const validatedData = userRegistrationSchema.parse(req.body);
      const { email, password, firstName, lastName } = validatedData;

      // Check if user already exists
      const existingUser = await storage.getUserByEmail(email);
      if (existingUser) {
        return res.status(409).json({ error: "User with this email already exists" });
      }

      // Hash password and create user
      const passwordHash = await hashPassword(password);
      const user = await storage.createUserWithPassword(email, passwordHash, firstName, lastName);
      
      // Log the user in
      loginUser(req, user);
      
      res.status(201).json({ 
        message: "User created successfully",
        user: {
          id: user.id,
          email: user.email,
          firstName: user.firstName,
          lastName: user.lastName,
          role: user.role,
          subscriptionTier: user.subscriptionTier
        }
      });
    } catch (error: any) {
      console.error("Registration error:", error);
      if (error.name === 'ZodError') {
        return res.status(400).json({ error: "Invalid input data", details: error.errors });
      }
      res.status(500).json({ error: "Failed to create user" });
    }
  });

  app.post('/api/auth/login', authLimiter, async (req, res) => {
    try {
      const validatedData = userLoginSchema.parse(req.body);
      const { email, password } = validatedData;

      // Get user by email
      const user = await storage.getUserByEmail(email);
      if (!user || !user.passwordHash) {
        return res.status(401).json({ error: "Invalid email or password" });
      }

      // Verify password
      const isValidPassword = await verifyPassword(password, user.passwordHash);
      if (!isValidPassword) {
        return res.status(401).json({ error: "Invalid email or password" });
      }

      // Log the user in
      loginUser(req, user);
      
      res.json({ 
        message: "Login successful",
        user: {
          id: user.id,
          email: user.email,
          firstName: user.firstName,
          lastName: user.lastName,
          role: user.role,
          subscriptionTier: user.subscriptionTier
        }
      });
    } catch (error: any) {
      console.error("Login error:", error);
      if (error.name === 'ZodError') {
        return res.status(400).json({ error: "Invalid input data", details: error.errors });
      }
      res.status(500).json({ error: "Login failed" });
    }
  });

  app.post('/api/auth/logout', async (req, res) => {
    try {
      await logoutUser(req);
      res.json({ message: "Logout successful" });
    } catch (error) {
      console.error("Logout error:", error);
      res.status(500).json({ error: "Logout failed" });
    }
  });

  app.get('/api/auth/me', isAuthenticated, async (req, res) => {
    try {
      const user = req.user as User;
      res.json({
        id: user.id,
        email: user.email,
        firstName: user.firstName,
        lastName: user.lastName,
        role: user.role,
        subscriptionTier: user.subscriptionTier
      });
    } catch (error) {
      console.error("Error fetching user:", error);
      res.status(500).json({ error: "Failed to fetch user" });
    }
  });

  // Object storage routes for audio files
  app.get("/objects/:objectPath(*)", isAuthenticated, async (req, res) => {
    const userId = (req.user as User).id;
    const objectStorageService = new ObjectStorageService();
    try {
      const objectFile = await objectStorageService.getObjectEntityFile(
        req.path,
      );
      const canAccess = await objectStorageService.canAccessObjectEntity({
        objectFile,
        userId: userId,
        requestedPermission: ObjectPermission.READ,
      });
      if (!canAccess) {
        return res.sendStatus(401);
      }
      objectStorageService.downloadObject(objectFile, res);
    } catch (error) {
      console.error("Error checking object access:", error);
      if (error instanceof ObjectNotFoundError) {
        return res.sendStatus(404);
      }
      return res.sendStatus(500);
    }
  });

  app.post("/api/objects/upload", isAuthenticated, async (req, res) => {
    const objectStorageService = new ObjectStorageService();
    const uploadURL = await objectStorageService.getObjectEntityUploadURL();
    res.json({ uploadURL });
  });

  // Audio processing routes
  app.post("/api/audio/upload", isAuthenticated, async (req, res) => {
    try {
      const userId = (req.user as User).id;
      const { filename, objectPath, targetFrequency } = req.body;

      if (!filename || !objectPath || !targetFrequency) {
        return res.status(400).json({ error: "Missing required fields" });
      }

      // Check subscription limits
      const currentDate = new Date();
      const month = currentDate.getMonth() + 1;
      const year = currentDate.getFullYear();
      
      const user = await storage.getUser(userId);
      const usage = await storage.getOrCreateUsageTracking(userId, "retune", month, year);

      // Check limits based on subscription tier
      const limits = {
        free: 0,
        basic: 5,
        pro: 50,
        studio: Infinity,
      };

      const limit = limits[user?.subscriptionTier as keyof typeof limits] || 0;
      if ((usage.count || 0) >= limit) {
        return res.status(429).json({ error: "Upload limit reached for your subscription tier" });
      }

      // Create audio file record
      const audioFile = await storage.createAudioFile({
        userId,
        originalFilename: filename,
        objectPath,
        targetFrequency: parseInt(targetFrequency),
      });

      // Set ACL policy for the uploaded file
      const objectStorageService = new ObjectStorageService();
      await objectStorageService.trySetObjectEntityAclPolicy(objectPath, {
        owner: userId,
        visibility: "private",
      });

      // Increment usage
      await storage.incrementUsage(userId, "retune", month, year);

      res.json({ audioFileId: audioFile.id, status: "uploaded" });
    } catch (error) {
      console.error("Error handling audio upload:", error);
      res.status(500).json({ error: "Failed to process audio upload" });
    }
  });

  app.post("/api/audio/process", isAuthenticated, async (req, res) => {
    try {
      const { audioFileId } = req.body;
      const userId = (req.user as User).id;

      const audioFile = await storage.getAudioFile(audioFileId);
      if (!audioFile || audioFile.userId !== userId) {
        return res.status(404).json({ error: "Audio file not found" });
      }

      // Update status to processing
      await storage.updateAudioFileStatus(audioFileId, "processing");

      // In a real implementation, this would:
      // 1. Download the file from object storage
      // 2. Process it using audio libraries
      // 3. Upload the processed version
      // 4. Update the status to completed

      // For now, simulate processing
      setTimeout(async () => {
        await storage.updateAudioFileStatus(audioFileId, "completed");
      }, 5000);

      res.json({ status: "processing_started" });
    } catch (error) {
      console.error("Error processing audio:", error);
      res.status(500).json({ error: "Failed to process audio" });
    }
  });

  app.get("/api/audio/status/:id", isAuthenticated, async (req, res) => {
    try {
      const audioFile = await storage.getAudioFile(req.params.id);
      const userId = (req.user as User).id;

      if (!audioFile || audioFile.userId !== userId) {
        return res.status(404).json({ error: "Audio file not found" });
      }

      res.json({ status: audioFile.status });
    } catch (error) {
      console.error("Error fetching audio status:", error);
      res.status(500).json({ error: "Failed to fetch audio status" });
    }
  });

  // Usage tracking routes
  app.get("/api/usage", isAuthenticated, async (req, res) => {
    try {
      const userId = (req.user as User).id;
      const currentDate = new Date();
      const month = currentDate.getMonth() + 1;
      const year = currentDate.getFullYear();

      const retuneUsage = await storage.getOrCreateUsageTracking(userId, "retune", month, year);
      const user = await storage.getUser(userId);

      const limits = {
        free: 0,
        basic: 5,
        pro: 50,
        studio: Infinity,
      };

      const limit = limits[user?.subscriptionTier as keyof typeof limits] || 0;

      res.json({
        retunesUsed: retuneUsage.count || 0,
        retunesLimit: limit,
        subscriptionTier: user?.subscriptionTier || "free",
      });
    } catch (error) {
      console.error("Error fetching usage:", error);
      res.status(500).json({ error: "Failed to fetch usage" });
    }
  });

  // Subscription routes
  app.post('/api/create-subscription', isAuthenticated, async (req, res) => {
    try {
      const userId = (req.user as User).id;
      const { priceId } = req.body;

      if (!priceId) {
        return res.status(400).json({ error: "Price ID is required" });
      }

      const user = await storage.getUser(userId);
      if (!user?.email) {
        return res.status(400).json({ error: "User email is required" });
      }

      // Create or get Stripe customer
      let customerId = user.stripeCustomerId;
      if (!customerId) {
        const customer = await stripe.customers.create({
          email: user.email,
          metadata: { userId },
        });
        customerId = customer.id;
        await storage.updateUserStripeInfo(userId, customerId, "");
      }

      // Create subscription
      const subscription = await stripe.subscriptions.create({
        customer: customerId,
        items: [{ price: priceId }],
        payment_behavior: 'default_incomplete',
        expand: ['latest_invoice.payment_intent'],
      });

      await storage.updateUserStripeInfo(userId, customerId, subscription.id);

      res.json({
        subscriptionId: subscription.id,
        clientSecret: (subscription.latest_invoice as any)?.payment_intent?.client_secret,
      });
    } catch (error) {
      console.error("Error creating subscription:", error);
      res.status(500).json({ error: "Failed to create subscription" });
    }
  });

  // Stripe webhook for subscription updates
  app.post('/api/webhooks/stripe', async (req, res) => {
    try {
      const sig = req.headers['stripe-signature'] as string;
      const event = stripe.webhooks.constructEvent(
        req.body,
        sig,
        process.env.STRIPE_WEBHOOK_SECRET!
      );

      if (event.type === 'invoice.payment_succeeded') {
        const invoice = event.data.object as Stripe.Invoice;
        const subscription = await stripe.subscriptions.retrieve((invoice as any).subscription as string);
        
        // Update user subscription tier based on price
        const priceId = subscription.items.data[0].price.id;
        let tier = 'basic';
        
        // Map price IDs to tiers (these would need to be set up in Stripe)
        if (priceId.includes('pro')) tier = 'pro';
        if (priceId.includes('studio')) tier = 'studio';

        const customerId = subscription.customer as string;
        const customer = await stripe.customers.retrieve(customerId);
        const userId = (customer as any).metadata?.userId;

        if (userId) {
          await storage.updateSubscriptionTier(userId, tier);
        }
      }

      res.json({ received: true });
    } catch (error) {
      console.error("Webhook error:", error);
      res.status(400).json({ error: "Webhook processing failed" });
    }
  });

  const httpServer = createServer(app);
  return httpServer;
}
