import { useState, useEffect } from "react";
import { useLocation } from "wouter";
import { NavigationHeader } from "@/components/NavigationHeader";
import { AuthModals } from "@/components/AuthModals";
import { useAuth } from "@/hooks/useAuth";
import { apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { isUnauthorizedError } from "@/lib/authUtils";
import { Music, Zap, Crown, ArrowLeft, Check } from "lucide-react";
import { Link } from "wouter";

const CheckoutButton = ({ selectedPlan, priceId }: { selectedPlan: string, priceId: string }) => {
  const { toast } = useToast();
  const [isLoading, setIsLoading] = useState(false);

  const handleCheckout = async () => {
    setIsLoading(true);

    try {
      const response = await apiRequest("POST", "/api/create-checkout-session", {
        priceId,
      });
      
      // Handle different response statuses
      if (response.status === 401) {
        toast({
          title: "Session Expired",
          description: "Please log in again to continue with checkout.",
          variant: "destructive",
        });
        // Force page refresh to clear stale auth state
        setTimeout(() => window.location.reload(), 1500);
        return;
      }
      
      const data = await response.json();
      
      if (data.sessionUrl) {
        // Redirect to Stripe checkout
        window.location.href = data.sessionUrl;
      } else {
        throw new Error("No checkout URL received");
      }
    } catch (error) {
      console.error('Checkout error:', error);
      toast({
        title: "Checkout Error",
        description: "Failed to create checkout session. Please try again.",
        variant: "destructive",
      });
      setIsLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      <Button 
        onClick={handleCheckout}
        className="w-full bg-primary hover:bg-primary/90 text-primary-foreground py-3 text-lg font-semibold"
        disabled={isLoading}
        data-testid="button-start-checkout"
      >
        {isLoading ? 'Creating checkout...' : 'Start Your Free Trial'}
      </Button>
      
      <p className="text-xs text-muted-foreground text-center">
        You won't be charged during your 7-day free trial. Cancel anytime.
      </p>
    </div>
  );
};

export default function Subscribe() {
  const { isAuthenticated, isLoading, user } = useAuth();
  const { toast } = useToast();
  const [location] = useLocation();
  const [selectedPlan, setSelectedPlan] = useState("basic");
  const [showLoginModal, setShowLoginModal] = useState(false);
  const [showSignupModal, setShowSignupModal] = useState(false);
  const [priceIds, setPriceIds] = useState<Record<string, string>>({});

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
    const params = new URLSearchParams(window.location.search);
    const plan = params.get('plan');
    if (plan && ['basic', 'pro', 'studio'].includes(plan)) {
      setSelectedPlan(plan);
    }
  }, [location]);

  // Check for payment success from Stripe checkout
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    if (params.get('payment') === 'success') {
      toast({
        title: "Payment Successful",
        description: "Welcome to Frequency Shift! Your subscription is now active.",
      });
      // Redirect to home after showing success message
      setTimeout(() => {
        window.location.href = '/';
      }, 2000);
    } else if (params.get('payment') === 'cancelled') {
      toast({
        title: "Payment Cancelled",
        description: "Your payment was cancelled. You can try again anytime.",
        variant: "destructive",
      });
    }
  }, [toast]);

  useEffect(() => {
    if (!isAuthenticated) return;

    const fetchPriceIds = async () => {
      try {
        // Get the actual Stripe price IDs from the backend configuration
        const priceIdResponse = await apiRequest("GET", "/api/stripe/price-ids");
        const priceIdMap = await priceIdResponse.json();
        setPriceIds(priceIdMap);
      } catch (error) {
        if (isUnauthorizedError(error as Error)) {
          toast({
            title: "Unauthorized", 
            description: "Please log in to continue.",
            variant: "destructive",
          });
          openLoginModal();
        } else {
          toast({
            title: "Error",
            description: "Failed to load pricing information. Please try again.",
            variant: "destructive",
          });
        }
      }
    };

    fetchPriceIds();
  }, [isAuthenticated, toast]);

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
              <h3 className="text-lg font-semibold mb-6">Start Your Free Trial</h3>
              
              {priceIds[selectedPlan] ? (
                <CheckoutButton selectedPlan={selectedPlan} priceId={priceIds[selectedPlan]} />
              ) : (
                <div className="text-center py-8">
                  <div className="animate-spin w-8 h-8 border-4 border-primary border-t-transparent rounded-full mx-auto mb-4" />
                  <p className="text-muted-foreground">Loading checkout...</p>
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
