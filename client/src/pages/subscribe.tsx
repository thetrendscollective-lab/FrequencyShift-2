import { useState, useEffect } from "react";
import { useLocation } from "wouter";
import { NavigationHeader } from "@/components/NavigationHeader";
import { AuthModals } from "@/components/AuthModals";
import { useAuth } from "@/hooks/useAuth";
import { useStripe, Elements, PaymentElement, useElements } from '@stripe/react-stripe-js';
import { loadStripe } from '@stripe/stripe-js';
import { apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { isUnauthorizedError } from "@/lib/authUtils";
import { Music, Zap, Crown, ArrowLeft, Check } from "lucide-react";
import { Link } from "wouter";

const stripePublicKey = import.meta.env.TESTING_VITE_STRIPE_PUBLIC_KEY || import.meta.env.VITE_STRIPE_PUBLIC_KEY;
if (!stripePublicKey) {
  throw new Error('Missing required Stripe key: TESTING_VITE_STRIPE_PUBLIC_KEY or VITE_STRIPE_PUBLIC_KEY');
}
const stripePromise = loadStripe(stripePublicKey);

const SubscribeForm = ({ selectedPlan, setupIntentId, priceId }: { selectedPlan: string, setupIntentId: string, priceId: string }) => {
  const stripe = useStripe();
  const elements = useElements();
  const { toast } = useToast();
  const [isProcessing, setIsProcessing] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!stripe || !elements) {
      return;
    }

    setIsProcessing(true);

    try {
      // Confirm the setup intent to save payment method
      const { error: setupError } = await stripe.confirmSetup({
        elements,
        confirmParams: {
          return_url: `${window.location.origin}/subscribe?setup=success&setupIntentId=${setupIntentId}&priceId=${priceId}`,
        },
      });

      if (setupError) {
        toast({
          title: "Payment Method Setup Failed",
          description: setupError.message,
          variant: "destructive",
        });
      }
    } catch (error) {
      toast({
        title: "Payment Error",
        description: "An unexpected error occurred during payment method setup.",
        variant: "destructive",
      });
    } finally {
      setIsProcessing(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      <div className="bg-muted/50 rounded-lg p-4">
        <PaymentElement />
      </div>
      
      <Button 
        type="submit" 
        className="w-full bg-primary hover:bg-primary/90 text-primary-foreground py-3 text-lg font-semibold"
        disabled={!stripe || isProcessing}
        data-testid="button-confirm-payment"
      >
        {isProcessing ? 'Processing...' : 'Start Your Free Trial'}
      </Button>
      
      <p className="text-xs text-muted-foreground text-center">
        You won't be charged during your 7-day free trial. Cancel anytime.
      </p>
    </form>
  );
};

export default function Subscribe() {
  const { isAuthenticated, isLoading, user } = useAuth();
  const { toast } = useToast();
  const [location] = useLocation();
  const [clientSecret, setClientSecret] = useState("");
  const [setupIntentId, setSetupIntentId] = useState("");
  const [priceId, setPriceId] = useState("");
  const [selectedPlan, setSelectedPlan] = useState("basic");
  const [showLoginModal, setShowLoginModal] = useState(false);
  const [showSignupModal, setShowSignupModal] = useState(false);

  const openSignupModal = () => {
    setShowLoginModal(false);
    setShowSignupModal(true);
  };

  const openLoginModal = () => {
    setShowSignupModal(false);
    setShowLoginModal(true);
  };

  const closeModals = () => {
    setShowLoginModal(false);
    setShowSignupModal(false);
  };

  // Redirect if not authenticated
  useEffect(() => {
    if (!isLoading && !isAuthenticated) {
      toast({
        title: "Unauthorized",
        description: "You are logged out. Logging in again...",
        variant: "destructive",
      });
      setTimeout(() => {
        openLoginModal();
      }, 500);
      return;
    }
  }, [isAuthenticated, isLoading, toast]);

  // Get plan from URL params
  useEffect(() => {
    const params = new URLSearchParams(location.split('?')[1] || '');
    const plan = params.get('plan');
    if (plan && ['basic', 'pro', 'studio'].includes(plan)) {
      setSelectedPlan(plan);
    }
  }, [location]);

  // Check for setup success and create subscription
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    if (params.get('setup') === 'success') {
      const setupIntentId = params.get('setupIntentId');
      const priceId = params.get('priceId');
      
      if (setupIntentId && priceId) {
        const confirmSubscription = async () => {
          try {
            const response = await apiRequest("POST", "/api/confirm-subscription", {
              setupIntentId,
              priceId
            });
            const data = await response.json();
            
            if (data.subscriptionId) {
              toast({
                title: "Payment Successful",
                description: "Welcome to Frequency Shift! Your subscription is now active.",
              });
              // Redirect to home after showing success message
              setTimeout(() => {
                window.location.href = '/';
              }, 2000);
            }
          } catch (error) {
            toast({
              title: "Subscription Error",
              description: "Failed to create subscription. Please contact support.",
              variant: "destructive",
            });
          }
        };
        
        confirmSubscription();
      }
    }
  }, [toast]);

  useEffect(() => {
    if (!isAuthenticated || !selectedPlan) return;

    // Create subscription when component mounts
    const createSubscription = async () => {
      try {
        // Get the actual Stripe price IDs from the backend configuration
        const priceIdResponse = await apiRequest("GET", "/api/stripe/price-ids");
        const priceIdMap = await priceIdResponse.json();

        console.log("Price IDs:", priceIdMap);
        console.log("Selected plan:", selectedPlan);

        const response = await apiRequest("POST", "/api/create-subscription", { 
          priceId: priceIdMap[selectedPlan]
        });
        const data = await response.json();
        console.log("Setup intent response:", data);
        setClientSecret(data.clientSecret);
        setSetupIntentId(data.setupIntentId);
        setPriceId(data.priceId);
      } catch (error) {
        if (isUnauthorizedError(error as Error)) {
          toast({
            title: "Unauthorized", 
            description: "You are logged out. Logging in again...",
            variant: "destructive",
          });
          setTimeout(() => {
            openLoginModal();
          }, 500);
          return;
        }
        
        toast({
          title: "Subscription Error",
          description: "Failed to create subscription. Please try again.",
          variant: "destructive",
        });
      }
    };

    createSubscription();
  }, [isAuthenticated, selectedPlan, toast]);

  const planDetails = {
    basic: {
      name: 'Basic',
      price: '$2.99',
      icon: Music,
      color: 'text-green-400',
      bgColor: 'bg-green-500/20',
      features: ['Basic tuner access', '5 retunes per month', 'Education content']
    },
    pro: {
      name: 'Pro', 
      price: '$9.99',
      icon: Zap,
      color: 'text-purple-400',
      bgColor: 'bg-purple-500/20',
      features: ['All Solfeggio frequencies', '50 retunes per month', 'Advanced tools']
    },
    studio: {
      name: 'Studio',
      price: '$29.99', 
      icon: Crown,
      color: 'text-amber-400',
      bgColor: 'bg-amber-500/20',
      features: ['Unlimited retunes', 'Batch processing', 'Studio tools']
    }
  };

  const plan = planDetails[selectedPlan as keyof typeof planDetails];
  const Icon = plan?.icon || Music;

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <div className="animate-spin w-8 h-8 border-4 border-primary border-t-transparent rounded-full" />
      </div>
    );
  }

  if (!clientSecret && isAuthenticated) {
    return (
      <div className="min-h-screen bg-background text-foreground">
        <NavigationHeader />
        <div className="container mx-auto px-4 py-8">
          <div className="max-w-md mx-auto">
            <Card>
              <CardContent className="p-8 text-center">
                <div className="animate-spin w-8 h-8 border-4 border-primary border-t-transparent rounded-full mx-auto mb-4" />
                <h3 className="text-lg font-semibold mb-2">Setting Up Your Subscription</h3>
                <p className="text-muted-foreground">Please wait while we prepare your payment...</p>
              </CardContent>
            </Card>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background text-foreground">
      <NavigationHeader />

      <div className="container mx-auto px-4 py-8">
        <div className="max-w-2xl mx-auto">
          {/* Back Button */}
          <Link href="/pricing">
            <Button variant="ghost" className="mb-6" data-testid="button-back-pricing">
              <ArrowLeft className="w-4 h-4 mr-2" />
              Back to Pricing
            </Button>
          </Link>

          <div className="text-center mb-8">
            <h1 className="text-3xl font-bold mb-4">Complete Your Subscription</h1>
            <p className="text-muted-foreground">Start your 7-day free trial and transform your sound today</p>
          </div>

          {/* Selected Plan Summary */}
          {plan && (
            <Card className="mb-8">
              <CardContent className="p-6">
                <div className="flex items-center gap-4 mb-4">
                  <div className={`w-12 h-12 ${plan.bgColor} rounded-full flex items-center justify-center`}>
                    <Icon className={`w-6 h-6 ${plan.color}`} />
                  </div>
                  <div className="flex-1">
                    <div className="flex items-center gap-3">
                      <h3 className="text-xl font-bold">{plan.name} Plan</h3>
                      <Badge className={`${plan.bgColor} ${plan.color} border-0`}>
                        Selected
                      </Badge>
                    </div>
                    <p className="text-2xl font-bold">{plan.price}<span className="text-base text-muted-foreground">/month</span></p>
                  </div>
                </div>
                <div className="text-sm text-muted-foreground">
                  <p className="mb-2">Includes:</p>
                  <ul className="space-y-1">
                    {plan.features.map((feature, index) => (
                      <li key={index}>• {feature}</li>
                    ))}
                  </ul>
                </div>
              </CardContent>
            </Card>
          )}

          {/* Payment Form */}
          <Card>
            <CardContent className="p-8">
              <h3 className="text-lg font-semibold mb-6">Payment Information</h3>
              
              {clientSecret && setupIntentId && priceId ? (
                <Elements stripe={stripePromise} options={{ clientSecret }}>
                  <SubscribeForm selectedPlan={selectedPlan} setupIntentId={setupIntentId} priceId={priceId} />
                </Elements>
              ) : (
                <div className="text-center py-8">
                  <div className="animate-spin w-8 h-8 border-4 border-primary border-t-transparent rounded-full mx-auto mb-4" />
                  <p className="text-muted-foreground">Loading payment form...</p>
                </div>
              )}
            </CardContent>
          </Card>

          {/* Trust Indicators */}
          <div className="text-center mt-8 space-y-4">
            <div className="flex items-center justify-center gap-6 text-xs text-muted-foreground">
              <div className="flex items-center gap-2">
                <div className="w-4 h-4 bg-green-500 rounded-full flex items-center justify-center">
                  <Check className="w-3 h-3 text-white" />
                </div>
                Secure Payment
              </div>
              <div className="flex items-center gap-2">
                <div className="w-4 h-4 bg-blue-500 rounded-full flex items-center justify-center">
                  <Check className="w-3 h-3 text-white" />
                </div>
                7-Day Free Trial
              </div>
              <div className="flex items-center gap-2">
                <div className="w-4 h-4 bg-purple-500 rounded-full flex items-center justify-center">
                  <Check className="w-3 h-3 text-white" />
                </div>
                Cancel Anytime
              </div>
            </div>
            <p className="text-xs text-muted-foreground">
              Payments processed securely by Stripe. Your card information is never stored on our servers.
            </p>
          </div>
        </div>
      </div>

      {/* Authentication Modals */}
      <AuthModals 
        showLoginModal={showLoginModal}
        showSignupModal={showSignupModal}
        onCloseLoginModal={() => setShowLoginModal(false)}
        onCloseSignupModal={() => setShowSignupModal(false)}
        onSwitchToSignup={openSignupModal}
        onSwitchToLogin={openLoginModal}
      />
    </div>
  );
}
