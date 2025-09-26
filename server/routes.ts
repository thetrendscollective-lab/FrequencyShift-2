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
import path from "path";

// Validate required environment variables at startup
const stripeSecretKey = process.env.TESTING_STRIPE_SECRET_KEY || process.env.STRIPE_SECRET_KEY;
if (!stripeSecretKey) {
  throw new Error('Missing required Stripe secret: TESTING_STRIPE_SECRET_KEY or STRIPE_SECRET_KEY');
}
if (!process.env.STRIPE_WEBHOOK_SECRET) {
  throw new Error('Missing required Stripe secret: STRIPE_WEBHOOK_SECRET');
}
// Use Replit's actual development domain with trusted certificates
const getAppUrl = () => {
  // Use the actual Replit development domain (has trusted certificates)
  if (process.env.REPLIT_DOMAINS) {
    return `https://${process.env.REPLIT_DOMAINS}`;
  }
  
  // First check for Replit's built-in app URL
  if (process.env.REPLIT_APP_URL) {
    return process.env.REPLIT_APP_URL;
  }
  
  // Honor explicit APP_URL override
  if (process.env.APP_URL) {
    return process.env.APP_URL;
  }
  
  return 'http://localhost:5000';
};

const APP_URL = getAppUrl();

const stripe = new Stripe(stripeSecretKey, {
  apiVersion: "2025-08-27.basil",
});

// SECURITY: Production-safe price ID to tier mapping
// Configure these with your actual Stripe price IDs from your dashboard
console.log('🔧 Stripe Price ID Environment Variables:', {
  STRIPE_BASIC_PRICE_ID: process.env.STRIPE_BASIC_PRICE_ID ? 'SET' : 'NOT_SET',
  STRIPE_PRO_PRICE_ID: process.env.STRIPE_PRO_PRICE_ID ? 'SET' : 'NOT_SET', 
  STRIPE_STUDIO_PRICE_ID: process.env.STRIPE_STUDIO_PRICE_ID ? 'SET' : 'NOT_SET'
});

const STRIPE_PRICE_ID_TO_TIER: Record<string, string> = {
  // Example configuration - replace with your actual Stripe price IDs:
  // 'price_1ABC123def456ghi': 'basic',
  // 'price_1DEF456ghi789jkl': 'pro', 
  // 'price_1GHI789jkl012mno': 'studio',
  // For now, using environment variables for security:
  ...(process.env.STRIPE_BASIC_PRICE_ID ? { [process.env.STRIPE_BASIC_PRICE_ID]: 'basic' } : {}),
  ...(process.env.STRIPE_PRO_PRICE_ID ? { [process.env.STRIPE_PRO_PRICE_ID]: 'pro' } : {}),
  ...(process.env.STRIPE_STUDIO_PRICE_ID ? { [process.env.STRIPE_STUDIO_PRICE_ID]: 'studio' } : {}),
};

console.log('🎯 Stripe Price ID Mapping:', STRIPE_PRICE_ID_TO_TIER);
console.log('🔍 Available Price IDs:', Object.keys(STRIPE_PRICE_ID_TO_TIER));

// SECURITY: Get list of allowed price IDs for validation
const ALLOWED_PRICE_IDS = new Set(Object.keys(STRIPE_PRICE_ID_TO_TIER));

// SECURITY: Helper function to validate price IDs
const validatePriceId = (priceId: string): boolean => {
  return ALLOWED_PRICE_IDS.has(priceId);
};

// SECURITY: Helper function to get tier from price ID (production-safe)
const getTierFromPriceId = (priceId: string): string | null => {
  return STRIPE_PRICE_ID_TO_TIER[priceId] || null;
};

// SECURITY: Helper function to validate return URLs using server-side APP_URL
const validateReturnUrl = (url: string): string => {
  if (!url) return APP_URL;
  
  try {
    const parsedUrl = new URL(url);
    const appUrl = new URL(APP_URL);
    
    // Only allow URLs from the same origin as our configured APP_URL
    if (parsedUrl.origin === appUrl.origin) {
      return url;
    } else {
      console.warn(`Rejected redirect URL from different origin: ${parsedUrl.origin} vs expected ${appUrl.origin}`);
      return APP_URL;
    }
  } catch (error) {
    console.warn(`Invalid URL provided, using APP_URL fallback: ${error}`);
    return APP_URL;
  }
};

export async function registerRoutes(app: Express): Promise<Server> {
  // Success and cancel routes for Stripe redirects (inline HTML)
  // Register these FIRST to prevent catch-all interference
  app.get('/success', (req, res) => {
    res.status(200).send(`
      <!DOCTYPE html>
      <html>
        <head>
          <title>Success</title>
          <meta name="viewport" content="width=device-width, initial-scale=1">
          <style>
            body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif; 
                   background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); 
                   min-height: 100vh; display: flex; align-items: center; justify-content: center; 
                   margin: 0; color: white; text-align: center; }
            .container { max-width: 500px; padding: 2rem; }
            h1 { font-size: 2rem; margin-bottom: 1rem; }
            p { font-size: 1.1rem; margin-bottom: 2rem; opacity: 0.9; }
            .button { background: white; color: #667eea; padding: 12px 24px; border-radius: 8px; 
                      text-decoration: none; font-weight: 600; display: inline-block; margin: 0.5rem; }
          </style>
        </head>
        <body>
          <div class="container">
            <h1>🎉 Success!</h1>
            <p>Your subscription was successful. Welcome to the Frequency Shift!</p>
            <a href="/" class="button">Go to App</a>
          </div>
          <script>
            setTimeout(() => window.location.href = '/', 3000);
          </script>
        </body>
      </html>
    `);
  });

  app.get('/cancel', (req, res) => {
    res.status(200).send(`
      <!DOCTYPE html>
      <html>
        <head>
          <title>Checkout Canceled</title>
          <meta name="viewport" content="width=device-width, initial-scale=1">
          <style>
            body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif; 
                   background: linear-gradient(135deg, #ffeaa7 0%, #fab1a0 100%); 
                   min-height: 100vh; display: flex; align-items: center; justify-content: center; 
                   margin: 0; color: #2d3436; text-align: center; }
            .container { max-width: 500px; padding: 2rem; }
            h1 { font-size: 2rem; margin-bottom: 1rem; }
            p { font-size: 1.1rem; margin-bottom: 2rem; opacity: 0.8; }
            .button { background: #2d3436; color: white; padding: 12px 24px; border-radius: 8px; 
                      text-decoration: none; font-weight: 600; display: inline-block; margin: 0.5rem; }
          </style>
        </head>
        <body>
          <div class="container">
            <h1>❌ Checkout Canceled</h1>
            <p>Your payment was not completed. You can try again anytime.</p>
            <a href="/pricing" class="button">Try Again</a>
            <a href="/" class="button">Back to App</a>
          </div>
        </body>
      </html>
    `);
  });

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

  // Add compatibility route for frontend that expects /api/auth/user
  app.get('/api/auth/user', isAuthenticated, async (req, res) => {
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
        studio: 999999, // Unlimited (very high number instead of Infinity to avoid JSON serialization issues)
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
      const { audioFileId, processingParams } = req.body;
      const userId = (req.user as User).id;

      if (!audioFileId) {
        return res.status(400).json({ error: "audioFileId is required" });
      }

      const audioFile = await storage.getAudioFile(audioFileId);
      if (!audioFile || audioFile.userId !== userId) {
        return res.status(404).json({ error: "Audio file not found" });
      }

      if (audioFile.status === "processing") {
        return res.status(409).json({ error: "Audio file is already being processed" });
      }

      if (audioFile.status === "completed") {
        return res.status(409).json({ error: "Audio file has already been processed" });
      }

      // Update audio file with processing parameters (gentle settings to preserve music)
      const params = {
        maxHarmonics: processingParams?.maxHarmonics || 2, // Only remove 440Hz and 880Hz to preserve music
        qFactor: processingParams?.qFactor || 15, // Gentle filtering to maintain audio quality
        injectionGain: processingParams?.injectionGain || 0.01, // Minimal gain to avoid artifacts
        ...processingParams
      };

      await storage.updateAudioFile(audioFileId, {
        processingParams: params
      });

      // Start real audio processing job in background
      console.log(`🎵 Starting audio processing job for file: ${audioFileId}`);
      
      // Don't await this - let it run in background
      AudioProcessor.startProcessingJob(audioFileId).catch(error => {
        console.error(`Failed to process audio file ${audioFileId}:`, error);
      });

      res.json({ 
        status: "processing_started",
        audioFileId,
        processingParams: params
      });
    } catch (error) {
      console.error("Error starting audio processing:", error);
      res.status(500).json({ error: "Failed to start audio processing" });
    }
  });

  app.get("/api/audio/status/:id", isAuthenticated, async (req, res) => {
    try {
      const audioFile = await storage.getAudioFile(req.params.id);
      const userId = (req.user as User).id;

      if (!audioFile || audioFile.userId !== userId) {
        return res.status(404).json({ error: "Audio file not found" });
      }

      // Get detailed processing status using AudioProcessor
      const processingStatus = await AudioProcessor.getProcessingStatus(req.params.id);

      res.json({
        audioFileId: audioFile.id,
        status: audioFile.status,
        originalFilename: audioFile.originalFilename,
        originalFrequency: audioFile.originalFrequency,
        targetFrequency: audioFile.targetFrequency,
        duration: audioFile.duration,
        processingParams: audioFile.processingParams,
        processingError: audioFile.processingError,
        processingStartedAt: audioFile.processingStartedAt,
        processedAt: audioFile.processedAt,
        processedObjectPath: audioFile.processedObjectPath,
        canDownload: audioFile.status === "completed" && audioFile.processedObjectPath,
        ...processingStatus
      });
    } catch (error) {
      console.error("Error fetching audio status:", error);
      res.status(500).json({ error: "Failed to fetch audio status" });
    }
  });

  app.get("/api/audio/download/:id", isAuthenticated, async (req, res) => {
    try {
      const audioFile = await storage.getAudioFile(req.params.id);
      const userId = (req.user as User).id;

      if (!audioFile || audioFile.userId !== userId) {
        return res.status(404).json({ error: "Audio file not found" });
      }

      if (audioFile.status !== "completed") {
        return res.status(400).json({ 
          error: "Audio file is not ready for download", 
          status: audioFile.status 
        });
      }

      if (!audioFile.processedObjectPath) {
        return res.status(404).json({ error: "Processed file not found" });
      }

      // Generate download filename with frequency info
      const originalName = audioFile.originalFilename || "audio";
      const baseName = originalName.replace(/\.[^/.]+$/, ""); // Remove extension
      const extension = originalName.includes('.') ? originalName.split('.').pop() : 'wav';
      const downloadFilename = `${baseName}_${audioFile.targetFrequency}Hz.${extension}`;

      try {
        // Get the file from Google Cloud Storage and stream it
        const objectStorageService = new ObjectStorageService();
        console.log(`📦 Serving processed audio: ${downloadFilename} for user ${userId}`);
        console.log(`📁 Processed file URL: ${audioFile.processedObjectPath}`);
        
        // Parse the storage URL to get bucket and object path
        const url = new URL(audioFile.processedObjectPath);
        const pathParts = url.pathname.split('/');
        const bucketName = pathParts[1]; // First part after /
        const objectPath = pathParts.slice(2).join('/'); // Rest of the path
        
        // Get the file object from Google Cloud Storage  
        const { Storage } = await import('@google-cloud/storage');
        const storage = new Storage();
        const bucket = storage.bucket(bucketName);
        const file = bucket.file(objectPath);
        
        // Check if file exists
        const [exists] = await file.exists();
        if (!exists) {
          return res.status(404).json({ error: "Processed file not found in storage" });
        }

        // Set appropriate headers for audio download
        res.setHeader('Content-Type', 'audio/wav');
        res.setHeader('Content-Disposition', `attachment; filename="${downloadFilename}"`);
        res.setHeader('Cache-Control', 'no-cache');

        // Stream the file directly to the response
        await objectStorageService.downloadObject(file, res);

      } catch (storageError) {
        console.error("Error accessing processed file:", storageError);
        if (storageError instanceof ObjectNotFoundError) {
          return res.status(404).json({ error: "Processed file not found in storage" });
        }
        return res.status(500).json({ error: "Failed to access processed file" });
      }

    } catch (error) {
      console.error("Error downloading processed audio:", error);
      res.status(500).json({ error: "Failed to download processed audio" });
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
        studio: 999999, // Unlimited (very high number instead of Infinity to avoid JSON serialization issues)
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

  // Get price IDs for frontend (secure endpoint)
  app.get('/api/stripe/price-ids', isAuthenticated, async (req, res) => {
    try {
      const priceIds = {
        basic: process.env.STRIPE_BASIC_PRICE_ID,
        pro: process.env.STRIPE_PRO_PRICE_ID,
        studio: process.env.STRIPE_STUDIO_PRICE_ID,
      };
      
      // Validate that all price IDs are available
      if (!priceIds.basic || !priceIds.pro || !priceIds.studio) {
        return res.status(500).json({ error: "Stripe price IDs not configured" });
      }
      
      res.json(priceIds);
    } catch (error) {
      console.error("Error fetching price IDs:", error);
      res.status(500).json({ error: "Failed to fetch price IDs" });
    }
  });

  // DEBUG: Price ID mapping endpoint for troubleshooting (ADMIN ONLY)
  app.get('/api/debug/stripe-config', isAuthenticated, async (req, res) => {
    try {
      const user = req.user as User;
      
      // SECURITY: Only allow access for admin users
      if (user.role !== 'admin') {
        return res.status(403).json({ error: 'Admin access required' });
      }
      
      const config = {
        priceIds: {
          basic: process.env.STRIPE_BASIC_PRICE_ID,
          pro: process.env.STRIPE_PRO_PRICE_ID,
          studio: process.env.STRIPE_STUDIO_PRICE_ID,
        },
        mapping: STRIPE_PRICE_ID_TO_TIER,
        allowedPriceIds: Array.from(ALLOWED_PRICE_IDS),
        webhookSecretConfigured: !!process.env.STRIPE_WEBHOOK_SECRET,
        stripeKeyConfigured: !!(process.env.STRIPE_SECRET_KEY || process.env.TESTING_STRIPE_SECRET_KEY),
        currentUser: {
          id: user.id,
          subscriptionTier: user.subscriptionTier,
          stripeCustomerId: user.stripeCustomerId,
          stripeSubscriptionId: user.stripeSubscriptionId,
        }
      };
      
      res.json(config);
    } catch (error) {
      console.error("Error fetching debug config:", error);
      res.status(500).json({ error: "Failed to fetch debug config" });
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

      // SECURITY: Validate price ID against allowlist
      if (!validatePriceId(priceId)) {
        console.warn(`Unauthorized price ID attempt: ${priceId}`);
        return res.status(400).json({ error: "Invalid price ID" });
      }

      const user = await storage.getUser(userId);
      if (!user?.email) {
        return res.status(400).json({ error: "User email is required" });
      }

      // Create or get Stripe customer with duplicate prevention
      let customerId = user.stripeCustomerId;
      if (!customerId) {
        // First check if customer already exists by email
        const existingCustomers = await stripe.customers.list({ 
          email: user.email,
          limit: 1 
        });
        
        if (existingCustomers.data.length > 0) {
          // Use existing customer
          customerId = existingCustomers.data[0].id;
          await storage.updateUserStripeInfo(userId, customerId, "");
        } else {
          // Create new customer
          const customer = await stripe.customers.create({
            email: user.email,
            metadata: { userId },
          });
          customerId = customer.id;
          await storage.updateUserStripeInfo(userId, customerId, "");
        }
      }

      // Create a setup intent first to collect payment method
      const setupIntent = await stripe.setupIntents.create({
        customer: customerId,
        payment_method_types: ['card'],
        usage: 'off_session',
        metadata: {
          priceId,
          userId,
        },
      });

      // Store the price ID and setup intent for later subscription creation
      // We'll create the actual subscription after payment method is attached
      const clientSecret = setupIntent.client_secret;

      if (!clientSecret) {
        return res.status(500).json({ error: 'No clientSecret returned from setup intent' });
      }

      // Don't create subscription yet - will be created after payment method is confirmed
      res.json({
        clientSecret,
        setupIntentId: setupIntent.id,
        priceId, // Send back so frontend knows what subscription to create after payment
      });
    } catch (error) {
      console.error("Error creating subscription:", error);
      res.status(500).json({ error: "Failed to create subscription" });
    }
  });

  // Complete subscription after setup intent is confirmed
  app.post('/api/confirm-subscription', isAuthenticated, async (req, res) => {
    try {
      const userId = (req.user as User).id;
      const { setupIntentId, priceId } = req.body;

      if (!setupIntentId || !priceId) {
        return res.status(400).json({ error: "Setup intent ID and price ID are required" });
      }

      // Retrieve the setup intent to get the payment method
      const setupIntent = await stripe.setupIntents.retrieve(setupIntentId);
      
      if (setupIntent.status !== 'succeeded') {
        return res.status(400).json({ error: "Payment method setup not completed" });
      }

      const paymentMethodId = setupIntent.payment_method;
      const customerId = setupIntent.customer;

      if (!paymentMethodId || !customerId) {
        return res.status(400).json({ error: "Payment method or customer not found" });
      }

      // Create the subscription with the confirmed payment method
      const subscription = await stripe.subscriptions.create({
        customer: customerId as string,
        items: [{ price: priceId }],
        default_payment_method: paymentMethodId as string,
        expand: ['latest_invoice.payment_intent'],
      });

      // Update user's subscription info
      await storage.updateUserStripeInfo(userId, customerId as string, subscription.id);

      res.json({
        subscriptionId: subscription.id,
        status: subscription.status,
      });
    } catch (error) {
      console.error("Error confirming subscription:", error);
      res.status(500).json({ error: "Failed to confirm subscription" });
    }
  });

  // Create checkout session for subscription
  app.post('/api/create-checkout-session', isAuthenticated, async (req, res) => {
    try {
      const userId = (req.user as User).id;
      const { priceId } = req.body;

      if (!priceId) {
        return res.status(400).json({ error: "Price ID is required" });
      }

      // SECURITY: Validate price ID against allowlist
      if (!validatePriceId(priceId)) {
        console.warn(`Unauthorized price ID attempt: ${priceId}`);
        return res.status(400).json({ error: "Invalid price ID" });
      }

      const user = await storage.getUser(userId);
      if (!user?.email) {
        return res.status(400).json({ error: "User email is required" });
      }

      // Create or get Stripe customer with duplicate prevention
      let customerId = user.stripeCustomerId;
      if (!customerId) {
        // First check if customer already exists by email
        const existingCustomers = await stripe.customers.list({ 
          email: user.email,
          limit: 1 
        });
        
        if (existingCustomers.data.length > 0) {
          // Use existing customer and ensure userId is in metadata
          customerId = existingCustomers.data[0].id;
          await stripe.customers.update(customerId, {
            metadata: { userId },
          });
          await storage.updateUserStripeInfo(userId, customerId, "");
        } else {
          // Create new customer
          const customer = await stripe.customers.create({
            email: user.email,
            metadata: { userId },
          });
          customerId = customer.id;
          await storage.updateUserStripeInfo(userId, customerId, "");
        }
      }

      // Configure proper success and cancel URLs with proper scheme
      const baseUrl = APP_URL.startsWith('http') ? APP_URL : `https://${APP_URL}`;
      const validSuccessUrl = `${baseUrl}/success`;
      const validCancelUrl = `${baseUrl}/cancel`;
      

      // Create checkout session
      const session = await stripe.checkout.sessions.create({
        customer: customerId,
        payment_method_types: ['card'],
        line_items: [
          {
            price: priceId,
            quantity: 1,
          },
        ],
        mode: 'subscription',
        success_url: validSuccessUrl,
        cancel_url: validCancelUrl,
        subscription_data: {
          trial_period_days: 7, // 7-day free trial
          metadata: {
            userId: userId,
          },
        },
        metadata: {
          userId: userId,
        },
      });


      res.json({
        sessionId: session.id,
        sessionUrl: session.url,
      });
    } catch (error) {
      console.error("Error creating checkout session:", error);
      res.status(500).json({ error: "Failed to create checkout session" });
    }
  });

  // Create customer portal session
  app.post('/api/create-portal-session', isAuthenticated, async (req, res) => {
    try {
      const userId = (req.user as User).id;
      const { returnUrl } = req.body;

      const user = await storage.getUser(userId);
      if (!user?.stripeCustomerId) {
        return res.status(400).json({ error: "No Stripe customer found. Please create a subscription first." });
      }

      // SECURITY: Validate return URL using server-side APP_URL (prevent open redirects)
      const validReturnUrl = validateReturnUrl(returnUrl);

      // Create portal session
      const session = await stripe.billingPortal.sessions.create({
        customer: user.stripeCustomerId,
        return_url: validReturnUrl,
      });

      res.json({
        portalUrl: session.url,
      });
    } catch (error) {
      console.error("Error creating portal session:", error);
      res.status(500).json({ error: "Failed to create portal session" });
    }
  });

  // Manual subscription sync endpoint for troubleshooting
  app.post('/api/sync-subscription', async (req, res) => {
    try {
      const user = req.session.user;
      if (!user) {
        return res.status(401).json({ error: "Not authenticated" });
      }

      console.log('🔄 Manual subscription sync requested for user:', user.id);

      if (!user.stripeSubscriptionId) {
        return res.status(400).json({ error: "No Stripe subscription found" });
      }

      // Fetch current subscription from Stripe
      const subscription = await stripe.subscriptions.retrieve(user.stripeSubscriptionId);
      console.log('📋 Current Stripe subscription:', {
        id: subscription.id,
        status: subscription.status,
        currentPeriodEnd: subscription.current_period_end,
        items: subscription.items.data.map(item => ({
          priceId: item.price.id,
          productId: item.price.product
        }))
      });

      // Get the price ID from the subscription
      const priceId = subscription.items.data[0]?.price.id;
      if (!priceId) {
        return res.status(400).json({ error: "No price ID found in subscription" });
      }

      // Map price ID to tier
      const newTier = getTierFromPriceId(priceId);
      if (!newTier) {
        return res.status(400).json({ error: `Unknown price ID: ${priceId}` });
      }

      console.log(`🔄 Updating user ${user.id} from ${user.subscriptionTier} to ${newTier}`);

      // Update user in database
      const updatedUser = await storage.updateUser(user.id, {
        subscriptionTier: newTier,
        updatedAt: new Date()
      });

      // Update session
      req.session.user = updatedUser;
      await new Promise<void>((resolve, reject) => {
        req.session.save((err) => {
          if (err) reject(err);
          else resolve();
        });
      });

      console.log('✅ Subscription synced successfully');
      
      res.json({ 
        success: true, 
        previousTier: user.subscriptionTier,
        newTier: newTier,
        subscriptionId: subscription.id,
        status: subscription.status
      });

    } catch (error) {
      console.error('❌ Error syncing subscription:', error);
      res.status(500).json({ error: "Failed to sync subscription" });
    }
  });

  // Enhanced Stripe webhook for subscription updates
  app.post('/api/webhooks/stripe', async (req, res) => {
    try {
      console.log('🔔 Webhook received:', {
        'stripe-signature': req.headers['stripe-signature'] ? 'present' : 'missing',
        'content-type': req.headers['content-type'],
        'user-agent': req.headers['user-agent'],
        bodySize: req.body ? req.body.length : 0
      });

      const sig = req.headers['stripe-signature'] as string;
      if (!sig) {
        console.error('❌ Missing Stripe signature in webhook');
        return res.status(400).json({ error: "Missing Stripe signature" });
      }

      const event = stripe.webhooks.constructEvent(
        req.body,
        sig,
        process.env.STRIPE_WEBHOOK_SECRET!
      );


      // Helper function to get user ID from customer
      const getUserIdFromCustomer = async (customerId: string): Promise<string | null> => {
        try {
          const customer = await stripe.customers.retrieve(customerId);
          return (customer as any).metadata?.userId || null;
        } catch (error) {
          console.error("Error retrieving customer:", error);
          return null;
        }
      };

      // SECURITY: Use production-safe tier mapping (no insecure fallbacks)
      const getSecureTierFromPriceId = (priceId: string): string | null => {
        const tier = getTierFromPriceId(priceId);
        if (!tier) {
          console.error(`SECURITY WARNING: Unknown price ID in webhook: ${priceId}`);
          return null;
        }
        return tier;
      };

      switch (event.type) {
        case 'checkout.session.completed': {
          const session = event.data.object as Stripe.Checkout.Session;
          console.log('🔔 Processing checkout.session.completed:', {
            mode: session.mode,
            subscription: session.subscription,
            customer: session.customer,
            paymentStatus: session.payment_status,
            status: session.status
          });
          
          if (session.mode === 'subscription' && session.subscription) {
            try {
              const subscription = await stripe.subscriptions.retrieve(session.subscription as string);
              const customerId = session.customer as string;
              
              console.log('📋 Subscription details:', {
                id: subscription.id,
                status: subscription.status,
                customerId: customerId,
                items: subscription.items.data.map(item => ({
                  priceId: item.price.id,
                  productId: item.price.product
                }))
              });
              
              const userId = await getUserIdFromCustomer(customerId);
              
              if (!userId) {
                console.error(`❌ CRITICAL: No userId found in customer metadata for customer ${customerId}`);
                const customer = await stripe.customers.retrieve(customerId);
                console.error('Customer metadata:', (customer as any).metadata);
                break;
              }
              
              if (subscription.items.data.length === 0) {
                console.error(`❌ CRITICAL: No subscription items found for subscription ${subscription.id}`);
                break;
              }
              
              const priceId = subscription.items.data[0].price.id;
              
              const tier = getSecureTierFromPriceId(priceId);
              
              if (tier) {
                // Update user's Stripe info and subscription tier
                const updatedUser = await storage.updateUserStripeInfo(userId, customerId, subscription.id);
                console.log('✅ Updated user Stripe info:', {
                  userId: updatedUser.id,
                  stripeCustomerId: updatedUser.stripeCustomerId,
                  stripeSubscriptionId: updatedUser.stripeSubscriptionId
                });
                
                const tierUpdatedUser = await storage.updateSubscriptionTier(userId, tier);
                console.log('🎉 Successfully updated subscription tier:', {
                  subscriptionTier: tierUpdatedUser.subscriptionTier,
                  stripeCustomerId: tierUpdatedUser.stripeCustomerId,
                  stripeSubscriptionId: tierUpdatedUser.stripeSubscriptionId
                });
              } else {
                console.error(`❌ FAILED: Cannot map price ID ${priceId} to tier`);
                console.error('Available price IDs:', Object.keys(STRIPE_PRICE_ID_TO_TIER));
                console.error('This means the webhook received a price ID that is not in our mapping!');
              }
            } catch (error) {
              console.error(`❌ ERROR processing subscription for session ${session.id}:`, error);
            }
          } else {
            console.log('ℹ️  Skipping non-subscription checkout session');
          }
          break;
        }

        case 'customer.subscription.created': {
          const subscription = event.data.object as Stripe.Subscription;
          
          const customerId = subscription.customer as string;
          const userId = await getUserIdFromCustomer(customerId);
          
          if (userId && subscription.items.data.length > 0) {
            const priceId = subscription.items.data[0].price.id;
            const tier = getSecureTierFromPriceId(priceId);
            
            if (tier) {
              await storage.updateUserStripeInfo(userId, customerId, subscription.id);
              await storage.updateSubscriptionTier(userId, tier);
            } else {
              console.error(`Failed to create subscription for user ${userId}: invalid price ID ${priceId}`);
            }
          }
          break;
        }

        case 'customer.subscription.updated': {
          const subscription = event.data.object as Stripe.Subscription;
          
          const customerId = subscription.customer as string;
          const userId = await getUserIdFromCustomer(customerId);
          
          if (userId && subscription.items.data.length > 0) {
            const priceId = subscription.items.data[0].price.id;
            const tier = getSecureTierFromPriceId(priceId);
            
            if (tier) {
              await storage.updateSubscriptionTier(userId, tier);
            } else {
              console.error(`Failed to update subscription for user ${userId}: invalid price ID ${priceId}`);
            }
          }
          break;
        }

        case 'customer.subscription.deleted': {
          const subscription = event.data.object as Stripe.Subscription;
          
          const customerId = subscription.customer as string;
          const userId = await getUserIdFromCustomer(customerId);
          
          if (userId) {
            await storage.updateSubscriptionTier(userId, 'free');
          }
          break;
        }

        case 'invoice.payment_succeeded': {
          const invoice = event.data.object as Stripe.Invoice;
          
          const subscriptionId = (invoice as any).subscription;
          if (subscriptionId && typeof subscriptionId === 'string') {
            const subscription = await stripe.subscriptions.retrieve(subscriptionId);
            const customerId = subscription.customer as string;
            const userId = await getUserIdFromCustomer(customerId);
            
            if (userId && subscription.items.data.length > 0) {
              const priceId = subscription.items.data[0].price.id;
              const tier = getSecureTierFromPriceId(priceId);
              
              if (tier) {
                await storage.updateSubscriptionTier(userId, tier);
              } else {
                console.error(`Failed to confirm tier for user ${userId}: invalid price ID ${priceId}`);
              }
            }
          }
          break;
        }

        case 'invoice.payment_failed': {
          const invoice = event.data.object as Stripe.Invoice;
          
          // Could implement logic here to notify user of failed payment
          // For now, just log the event
          const subscriptionId = (invoice as any).subscription;
          if (subscriptionId && typeof subscriptionId === 'string') {
            const subscription = await stripe.subscriptions.retrieve(subscriptionId);
            const customerId = subscription.customer as string;
            const userId = await getUserIdFromCustomer(customerId);
            
            if (userId) {
              // In production, you might want to send an email notification
            }
          }
          break;
        }

        default:
      }

      res.json({ received: true });
    } catch (error) {
      console.error("Webhook error:", error);
      
      // More detailed error handling
      if (error instanceof Error) {
        if (error.message.includes('No signatures found matching the expected signature')) {
          console.error("Invalid Stripe webhook signature");
          return res.status(401).json({ error: "Invalid signature" });
        } else if (error.message.includes('webhook')) {
          console.error("Webhook verification failed");
          return res.status(400).json({ error: "Webhook verification failed" });
        }
      }
      
      res.status(500).json({ error: "Webhook processing failed" });
    }
  });

  // Temporary admin endpoint to manually update subscription tier (for development)
  app.post("/api/admin/update-subscription", isAuthenticated, async (req, res) => {
    try {
      const userId = (req.user as User).id;
      const { tier } = req.body;
      
      if (!['free', 'basic', 'pro', 'studio'].includes(tier)) {
        return res.status(400).json({ error: "Invalid tier" });
      }
      
      const updatedUser = await storage.updateSubscriptionTier(userId, tier);
      console.log(`✅ Manually updated user ${userId} to ${tier} tier`);
      
      res.json({ 
        success: true, 
        userId: updatedUser.id,
        newTier: updatedUser.subscriptionTier 
      });
    } catch (error) {
      console.error("Error updating subscription tier:", error);
      res.status(500).json({ error: "Failed to update subscription tier" });
    }
  });

  const httpServer = createServer(app);
  return httpServer;
}
