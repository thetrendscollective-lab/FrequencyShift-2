import { useState } from "react";
import { NavigationHeader } from "@/components/NavigationHeader";
import { AuthModals } from "@/components/AuthModals";
import { useAuth } from "@/hooks/useAuth";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Link } from "wouter";
import { useToast } from "@/hooks/use-toast";
import { apiRequest } from "@/lib/queryClient";
import { 
  Music, 
  Zap, 
  Crown, 
  Check, 
  Star,
  Users,
  Clock,
  Infinity,
  Settings
} from "lucide-react";

export default function Pricing() {
  const { isAuthenticated, user } = useAuth();
  const { toast } = useToast();
  const [showLoginModal, setShowLoginModal] = useState(false);
  const [showSignupModal, setShowSignupModal] = useState(false);
  const [isLoadingPortal, setIsLoadingPortal] = useState(false);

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

  const handleManageSubscription = async () => {
    if (!isAuthenticated || !user) {
      toast({
        title: "Authentication Required",
        description: "Please sign in to manage your subscription.",
        variant: "destructive",
      });
      return;
    }

    setIsLoadingPortal(true);
    try {
      const response = await apiRequest("POST", "/api/create-portal-session", {
        returnUrl: `${window.location.origin}/pricing`
      });
      const data = await response.json();
      
      if (data.portalUrl) {
        // Redirect to Stripe customer portal
        window.location.href = data.portalUrl;
      } else {
        throw new Error("No portal URL received");
      }
    } catch (error) {
      console.error("Portal session error:", error);
      toast({
        title: "Error",
        description: "Failed to open subscription management. Please try again.",
        variant: "destructive",
      });
    } finally {
      setIsLoadingPortal(false);
    }
  };

  const plans = [
    {
      id: 'basic',
      name: 'Basic',
      price: '$2.99',
      description: 'Perfect for getting started',
      icon: Music,
      color: 'green',
      borderClass: 'subscription-basic',
      features: [
        'Access to education content',
        'Basic tuner (432 & 444 Hz)',
        '5 song retunes per month',
        'Basic audio recording',
        'Email support'
      ],
      priceId: import.meta.env.VITE_STRIPE_BASIC_PRICE_ID || 'price_basic'
    },
    {
      id: 'pro',
      name: 'Pro',
      price: '$9.99',
      description: 'For serious practitioners',
      icon: Zap,
      color: 'purple',
      borderClass: 'subscription-pro',
      popular: true,
      features: [
        'Everything in Basic',
        'All Solfeggio frequencies',
        '50 song retunes per month',
        'Longer audio file support',
        'Advanced recording tools',
        'Priority support'
      ],
      priceId: import.meta.env.VITE_STRIPE_PRO_PRICE_ID || 'price_pro'
    },
    {
      id: 'studio',
      name: 'Studio',
      price: '$29.99',
      description: 'Professional grade tools',
      icon: Crown,
      color: 'amber',
      borderClass: 'subscription-studio',
      features: [
        'Everything in Pro',
        'Unlimited uploads & retunes',
        'Batch processing',
        'Studio-level tools & presets',
        'Shareable links & folders',
        'White-label options',
        'Phone & chat support'
      ],
      priceId: import.meta.env.VITE_STRIPE_STUDIO_PRICE_ID || 'price_studio'
    }
  ];

  const getColorClasses = (color: string) => {
    const colorMap = {
      green: {
        bg: 'bg-green-500',
        bgHover: 'hover:bg-green-500/90',
        text: 'text-green-400',
        bgLight: 'bg-green-500/20',
        border: 'border-green-500'
      },
      purple: {
        bg: 'bg-purple-500',
        bgHover: 'hover:bg-purple-500/90',
        text: 'text-purple-400',
        bgLight: 'bg-purple-500/20',
        border: 'border-purple-500'
      },
      amber: {
        bg: 'bg-amber-500',
        bgHover: 'hover:bg-amber-500/90',
        text: 'text-amber-400',
        bgLight: 'bg-amber-500/20',
        border: 'border-amber-500'
      }
    };
    return colorMap[color as keyof typeof colorMap];
  };

  const currentTier = user?.subscriptionTier || 'free';

  return (
    <div className="min-h-screen bg-background text-foreground">
      <NavigationHeader />

      <div className="container mx-auto px-4 py-8">
        {/* Header */}
        <div className="text-center mb-16">
          <h1 className="text-4xl md:text-5xl font-bold mb-4">Choose Your Frequency</h1>
          <p className="text-muted-foreground text-lg">Start your journey to natural harmony with the perfect plan for you</p>
          {isAuthenticated && (
            <Badge className="mt-4 bg-primary/20 text-primary border-0">
              Current Plan: {currentTier.charAt(0).toUpperCase() + currentTier.slice(1)}
            </Badge>
          )}
        </div>

        {/* Pricing Cards */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-8 max-w-6xl mx-auto mb-16">
          {plans.map((plan) => {
            const Icon = plan.icon;
            const colors = getColorClasses(plan.color);
            const isCurrentPlan = currentTier === plan.id;

            return (
              <Card 
                key={plan.id}
                className={`relative hover:scale-105 transition-transform ${colors.border}`}
              >
                {plan.popular && (
                  <div className="absolute -top-3 left-1/2 transform -translate-x-1/2">
                    <Badge className="bg-purple-500 text-white px-4 py-1">
                      <Star className="w-3 h-3 mr-1" />
                      Most Popular
                    </Badge>
                  </div>
                )}
                {isCurrentPlan && (
                  <div className="absolute -top-3 right-4">
                    <Badge className="bg-primary text-primary-foreground px-3 py-1">
                      Current Plan
                    </Badge>
                  </div>
                )}
                
                <CardContent className="p-8">
                  <div className="text-center mb-8">
                    <div className={`w-16 h-16 ${colors.bgLight} rounded-full flex items-center justify-center mx-auto mb-4`}>
                      <Icon className={`w-8 h-8 ${colors.text}`} />
                    </div>
                    <h3 className="text-2xl font-bold mb-2">{plan.name}</h3>
                    <div className="text-4xl font-bold mb-2">
                      {plan.price}
                      <span className="text-lg text-muted-foreground">/month</span>
                    </div>
                    <p className="text-muted-foreground">{plan.description}</p>
                  </div>

                  <div className="space-y-4 mb-8">
                    {plan.features.map((feature, index) => (
                      <div key={index} className="flex items-center gap-3">
                        <Check className={`w-5 h-5 ${colors.text}`} />
                        <span className="text-sm">{feature}</span>
                      </div>
                    ))}
                  </div>

                  {isAuthenticated ? (
                    isCurrentPlan ? (
                      <Button 
                        onClick={handleManageSubscription}
                        disabled={isLoadingPortal}
                        className="w-full bg-primary hover:bg-primary/90 text-primary-foreground font-semibold"
                        data-testid={`button-manage-subscription-${plan.id}`}
                      >
                        <Settings className="w-4 h-4 mr-2" />
                        {isLoadingPortal ? "Opening..." : "Manage Subscription"}
                      </Button>
                    ) : (
                      <Link href={`/subscribe?plan=${plan.id}`}>
                        <Button 
                          className={`w-full ${colors.bg} ${colors.bgHover} text-white font-semibold`}
                          data-testid={`button-subscribe-${plan.id}`}
                        >
                          {currentTier === 'free' ? 'Start Free Trial' : 'Upgrade'}
                        </Button>
                      </Link>
                    )
                  ) : (
                    <Link href={`/subscribe?plan=${plan.id}`}>
                      <Button 
                        className={`w-full ${colors.bg} ${colors.bgHover} text-white font-semibold`}
                        data-testid={`button-subscribe-${plan.id}`}
                      >
                        Start Free Trial
                      </Button>
                    </Link>
                  )}
                </CardContent>
              </Card>
            );
          })}
        </div>

        {/* Feature Comparison Table */}
        <Card className="mb-16">
          <CardContent className="p-8">
            <h3 className="text-2xl font-bold text-center mb-8">Feature Comparison</h3>
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead>
                  <tr className="border-b border-border">
                    <th className="text-left py-4 font-semibold">Feature</th>
                    <th className="text-center py-4 font-semibold">Free</th>
                    <th className="text-center py-4 font-semibold">Basic</th>
                    <th className="text-center py-4 font-semibold">Pro</th>
                    <th className="text-center py-4 font-semibold">Studio</th>
                  </tr>
                </thead>
                <tbody>
                  <tr className="border-b border-border/50">
                    <td className="py-4">Education Content</td>
                    <td className="text-center py-4"><Check className="w-5 h-5 text-green-400 mx-auto" /></td>
                    <td className="text-center py-4"><Check className="w-5 h-5 text-green-400 mx-auto" /></td>
                    <td className="text-center py-4"><Check className="w-5 h-5 text-green-400 mx-auto" /></td>
                    <td className="text-center py-4"><Check className="w-5 h-5 text-green-400 mx-auto" /></td>
                  </tr>
                  <tr className="border-b border-border/50">
                    <td className="py-4">Instrument Tuner</td>
                    <td className="text-center py-4">-</td>
                    <td className="text-center py-4"><Check className="w-5 h-5 text-green-400 mx-auto" /></td>
                    <td className="text-center py-4"><Check className="w-5 h-5 text-green-400 mx-auto" /></td>
                    <td className="text-center py-4"><Check className="w-5 h-5 text-green-400 mx-auto" /></td>
                  </tr>
                  <tr className="border-b border-border/50">
                    <td className="py-4">Song Retunes per Month</td>
                    <td className="text-center py-4">0</td>
                    <td className="text-center py-4">5</td>
                    <td className="text-center py-4">50</td>
                    <td className="text-center py-4"><Infinity className="w-5 h-5 text-amber-400 mx-auto" /></td>
                  </tr>
                  <tr className="border-b border-border/50">
                    <td className="py-4">Available Frequencies</td>
                    <td className="text-center py-4">Demo only</td>
                    <td className="text-center py-4">432, 444 Hz</td>
                    <td className="text-center py-4">All Solfeggio + Natural</td>
                    <td className="text-center py-4">All + Custom</td>
                  </tr>
                  <tr className="border-b border-border/50">
                    <td className="py-4">Max File Size</td>
                    <td className="text-center py-4">-</td>
                    <td className="text-center py-4">10 MB</td>
                    <td className="text-center py-4">50 MB</td>
                    <td className="text-center py-4">100 MB</td>
                  </tr>
                  <tr>
                    <td className="py-4">Batch Processing</td>
                    <td className="text-center py-4">-</td>
                    <td className="text-center py-4">-</td>
                    <td className="text-center py-4">-</td>
                    <td className="text-center py-4"><Check className="w-5 h-5 text-green-400 mx-auto" /></td>
                  </tr>
                </tbody>
              </table>
            </div>
          </CardContent>
        </Card>

        {/* FAQ Section */}
        <Card>
          <CardContent className="p-8">
            <h3 className="text-2xl font-bold text-center mb-8">Frequently Asked Questions</h3>
            <div className="space-y-6 max-w-3xl mx-auto">
              <div>
                <h4 className="font-semibold mb-2">What's included in the free trial?</h4>
                <p className="text-sm text-muted-foreground">
                  All paid plans include a 7-day free trial with full access to all features. No credit card required to start.
                </p>
              </div>
              <div>
                <h4 className="font-semibold mb-2">Can I change plans anytime?</h4>
                <p className="text-sm text-muted-foreground">
                  Yes! You can upgrade, downgrade, or cancel your subscription at any time. Changes take effect at the next billing cycle.
                </p>
              </div>
              <div>
                <h4 className="font-semibold mb-2">What audio formats are supported?</h4>
                <p className="text-sm text-muted-foreground">
                  We support MP3, WAV, M4A, and AAC formats. File size limits depend on your subscription tier.
                </p>
              </div>
              <div>
                <h4 className="font-semibold mb-2">Is the audio quality preserved?</h4>
                <p className="text-sm text-muted-foreground">
                  Yes! Our frequency shifting algorithms maintain the original audio quality while precisely adjusting the pitch.
                </p>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Bottom CTA */}
        <div className="text-center mt-12">
          <p className="text-muted-foreground mb-4">All plans include a 7-day free trial • Cancel anytime</p>
          {!isAuthenticated && (
            <Button 
              className="bg-primary hover:bg-primary/90 px-8 py-4 text-lg font-semibold"
              onClick={openSignupModal}
              data-testid="button-get-started"
            >
              Get Started for Free
            </Button>
          )}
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
