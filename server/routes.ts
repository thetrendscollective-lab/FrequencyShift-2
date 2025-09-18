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

// Validate required environment variables at startup
const stripeSecretKey = process.env.TESTING_STRIPE_SECRET_KEY || process.env.STRIPE_SECRET_KEY;
if (!stripeSecretKey) {
  throw new Error('Missing required Stripe secret: TESTING_STRIPE_SECRET_KEY or STRIPE_SECRET_KEY');
}
if (!process.env.STRIPE_WEBHOOK_SECRET) {
  throw new Error('Missing required Stripe secret: STRIPE_WEBHOOK_SECRET');
}
if (!process.env.APP_URL) {
  // Set default APP_URL for development
  process.env.APP_URL = 'http://localhost:5000';
}

const stripe = new Stripe(stripeSecretKey, {
  apiVersion: "2025-08-27.basil",
});

// SECURITY: Production-safe price ID to tier mapping
// Configure these with your actual Stripe price IDs from your dashboard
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
  if (!url) return process.env.APP_URL!;
  
  try {
    const parsedUrl = new URL(url);
    const appUrl = new URL(process.env.APP_URL!);
    
    // Only allow URLs from the same origin as our configured APP_URL
    if (parsedUrl.origin === appUrl.origin) {
      return url;
    } else {
      console.warn(`Rejected redirect URL from different origin: ${parsedUrl.origin} vs expected ${appUrl.origin}`);
      return process.env.APP_URL!;
    }
  } catch (error) {
    console.warn(`Invalid URL provided, using APP_URL fallback: ${error}`);
    return process.env.APP_URL!;
  }
};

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

      // Configure proper success and cancel URLs - force production URL
      const baseUrl = 'https://frequency-shift-2-thetrendscollec.replit.app';
      const validSuccessUrl = `${baseUrl}/success`;
      const validCancelUrl = `${baseUrl}/cancel`;
      
      console.log('🔍 STRIPE CHECKOUT DEBUG:');
      console.log('Base URL:', baseUrl);
      console.log('Success URL:', validSuccessUrl);
      console.log('Cancel URL:', validCancelUrl);
      console.log('Price ID:', priceId);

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

      console.log('✅ CHECKOUT SESSION CREATED:');
      console.log('Session ID:', session.id);
      console.log('Session URL:', session.url);
      console.log('Actual success_url in session:', session.success_url);
      console.log('Actual cancel_url in session:', session.cancel_url);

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

  // Enhanced Stripe webhook for subscription updates
  app.post('/api/webhooks/stripe', async (req, res) => {
    try {
      const sig = req.headers['stripe-signature'] as string;
      const event = stripe.webhooks.constructEvent(
        req.body,
        sig,
        process.env.STRIPE_WEBHOOK_SECRET!
      );

      console.log(`Received Stripe webhook: ${event.type}`);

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
          console.log(`Checkout session completed: ${session.id}`);
          
          if (session.mode === 'subscription' && session.subscription) {
            const subscription = await stripe.subscriptions.retrieve(session.subscription as string);
            const customerId = session.customer as string;
            const userId = await getUserIdFromCustomer(customerId);
            
            if (userId && subscription.items.data.length > 0) {
              const priceId = subscription.items.data[0].price.id;
              const tier = getSecureTierFromPriceId(priceId);
              
              if (tier) {
                await storage.updateUserStripeInfo(userId, customerId, subscription.id);
                await storage.updateSubscriptionTier(userId, tier);
                console.log(`Updated user ${userId} to ${tier} tier`);
              } else {
                console.error(`Failed to update user ${userId}: invalid price ID ${priceId}`);
              }
            }
          }
          break;
        }

        case 'customer.subscription.created': {
          const subscription = event.data.object as Stripe.Subscription;
          console.log(`Subscription created: ${subscription.id}`);
          
          const customerId = subscription.customer as string;
          const userId = await getUserIdFromCustomer(customerId);
          
          if (userId && subscription.items.data.length > 0) {
            const priceId = subscription.items.data[0].price.id;
            const tier = getSecureTierFromPriceId(priceId);
            
            if (tier) {
              await storage.updateUserStripeInfo(userId, customerId, subscription.id);
              await storage.updateSubscriptionTier(userId, tier);
              console.log(`Created subscription for user ${userId} with ${tier} tier`);
            } else {
              console.error(`Failed to create subscription for user ${userId}: invalid price ID ${priceId}`);
            }
          }
          break;
        }

        case 'customer.subscription.updated': {
          const subscription = event.data.object as Stripe.Subscription;
          console.log(`Subscription updated: ${subscription.id}`);
          
          const customerId = subscription.customer as string;
          const userId = await getUserIdFromCustomer(customerId);
          
          if (userId && subscription.items.data.length > 0) {
            const priceId = subscription.items.data[0].price.id;
            const tier = getSecureTierFromPriceId(priceId);
            
            if (tier) {
              await storage.updateSubscriptionTier(userId, tier);
              console.log(`Updated user ${userId} subscription to ${tier} tier`);
            } else {
              console.error(`Failed to update subscription for user ${userId}: invalid price ID ${priceId}`);
            }
          }
          break;
        }

        case 'customer.subscription.deleted': {
          const subscription = event.data.object as Stripe.Subscription;
          console.log(`Subscription cancelled: ${subscription.id}`);
          
          const customerId = subscription.customer as string;
          const userId = await getUserIdFromCustomer(customerId);
          
          if (userId) {
            await storage.updateSubscriptionTier(userId, 'free');
            console.log(`Downgraded user ${userId} to free tier after cancellation`);
          }
          break;
        }

        case 'invoice.payment_succeeded': {
          const invoice = event.data.object as Stripe.Invoice;
          console.log(`Payment succeeded for invoice: ${invoice.id}`);
          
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
                console.log(`Confirmed ${tier} tier for user ${userId} after successful payment`);
              } else {
                console.error(`Failed to confirm tier for user ${userId}: invalid price ID ${priceId}`);
              }
            }
          }
          break;
        }

        case 'invoice.payment_failed': {
          const invoice = event.data.object as Stripe.Invoice;
          console.log(`Payment failed for invoice: ${invoice.id}`);
          
          // Could implement logic here to notify user of failed payment
          // For now, just log the event
          const subscriptionId = (invoice as any).subscription;
          if (subscriptionId && typeof subscriptionId === 'string') {
            const subscription = await stripe.subscriptions.retrieve(subscriptionId);
            const customerId = subscription.customer as string;
            const userId = await getUserIdFromCustomer(customerId);
            
            if (userId) {
              console.log(`Payment failed for user ${userId} - subscription may be at risk`);
              // In production, you might want to send an email notification
            }
          }
          break;
        }

        default:
          console.log(`Unhandled event type: ${event.type}`);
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

  // Success and cancel routes for Stripe redirects (server-side HTML)
  app.get('/success', (req, res) => {
    res.send(`
      <!DOCTYPE html>
      <html lang="en">
      <head>
        <meta charset="UTF-8">
        <meta name="viewport" content="width=device-width, initial-scale=1.0">
        <title>Subscription Success - Frequency Shift</title>
        <style>
          body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif; background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); min-height: 100vh; display: flex; align-items: center; justify-content: center; margin: 0; color: white; }
          .container { text-align: center; max-width: 500px; padding: 2rem; }
          .icon { font-size: 4rem; margin-bottom: 1rem; }
          h1 { font-size: 2rem; margin-bottom: 1rem; }
          p { font-size: 1.1rem; margin-bottom: 2rem; opacity: 0.9; }
          .button { background: white; color: #667eea; padding: 12px 24px; border-radius: 8px; text-decoration: none; font-weight: 600; display: inline-block; margin: 0.5rem; transition: transform 0.2s; }
          .button:hover { transform: translateY(-1px); }
        </style>
      </head>
      <body>
        <div class="container">
          <div class="icon">🎉</div>
          <h1>Success! Your subscription is active.</h1>
          <p>Thank you for supporting the Frequency Shift App! Your 7-day free trial has started.</p>
          <a href="/" class="button">Go to App Dashboard</a>
          <a href="/pricing" class="button">View Subscription Details</a>
        </div>
        <script>
          // Auto-redirect to app after 5 seconds
          setTimeout(() => window.location.href = '/', 5000);
        </script>
      </body>
      </html>
    `);
  });

  app.get('/cancel', (req, res) => {
    res.send(`
      <!DOCTYPE html>
      <html lang="en">
      <head>
        <meta charset="UTF-8">
        <meta name="viewport" content="width=device-width, initial-scale=1.0">
        <title>Checkout Canceled - Frequency Shift</title>
        <style>
          body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif; background: linear-gradient(135deg, #ffeaa7 0%, #fab1a0 100%); min-height: 100vh; display: flex; align-items: center; justify-content: center; margin: 0; color: #2d3436; }
          .container { text-align: center; max-width: 500px; padding: 2rem; }
          .icon { font-size: 4rem; margin-bottom: 1rem; }
          h1 { font-size: 2rem; margin-bottom: 1rem; }
          p { font-size: 1.1rem; margin-bottom: 2rem; opacity: 0.8; }
          .button { background: #2d3436; color: white; padding: 12px 24px; border-radius: 8px; text-decoration: none; font-weight: 600; display: inline-block; margin: 0.5rem; transition: transform 0.2s; }
          .button:hover { transform: translateY(-1px); }
        </style>
      </head>
      <body>
        <div class="container">
          <div class="icon">⚠️</div>
          <h1>Checkout Canceled</h1>
          <p>No worries! You can try again anytime. Your account remains active with free features.</p>
          <a href="/pricing" class="button">Try Again</a>
          <a href="/" class="button">Back to App</a>
        </div>
      </body>
      </html>
    `);
  });

  const httpServer = createServer(app);
  return httpServer;
}
