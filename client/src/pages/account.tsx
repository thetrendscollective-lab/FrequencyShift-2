import { useAuth } from "@/hooks/useAuth";
import { useQuery, useMutation } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { Progress } from "@/components/ui/progress";
import { useToast } from "@/hooks/use-toast";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { NavigationHeader } from "@/components/NavigationHeader";
import { Music, Zap, Crown, Settings, LogOut, CreditCard, User, Sparkles } from "lucide-react";
import { useLocation } from "wouter";

export default function Account() {
  const { user, isAuthenticated } = useAuth();
  const [, setLocation] = useLocation();
  const { toast } = useToast();

  // Redirect if not authenticated
  if (!isAuthenticated) {
    setLocation("/login");
    return null;
  }

  const { data: usage } = useQuery<{
    retunesUsed: number;
    retunesLimit: number;
    subscriptionTier: string;
  }>({
    queryKey: ["/api/usage"],
  });

  const logoutMutation = useMutation({
    mutationFn: async () => {
      const response = await apiRequest("POST", "/api/auth/logout", {});
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/auth/user"] });
      toast({
        title: "Logged Out",
        description: "You've been successfully logged out.",
      });
      setLocation("/");
    },
    onError: (error: Error) => {
      toast({
        title: "Logout Failed",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  const handleManageSubscription = async () => {
    try {
      const response = await apiRequest("POST", "/api/create-portal-session", {
        returnUrl: window.location.origin + "/account",
      });
      
      const result = await response.json();
      if (result.portalUrl) {
        window.location.href = result.portalUrl;
      } else {
        throw new Error("No portal URL received");
      }
    } catch (error: any) {
      toast({
        title: "Error",
        description: error.message || "Failed to open billing portal",
        variant: "destructive",
      });
    }
  };

  const syncSubscriptionMutation = useMutation({
    mutationFn: async () => {
      const response = await apiRequest("POST", "/api/sync-subscription", {});
      return response.json();
    },
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: ["/api/auth/user"] });
      queryClient.invalidateQueries({ queryKey: ["/api/usage"] });
      toast({
        title: "Subscription Synced!",
        description: `Updated from ${data.previousTier} to ${data.newTier} plan`,
      });
    },
    onError: (error: any) => {
      toast({
        title: "Sync Failed",
        description: error.message || "Failed to sync subscription",
        variant: "destructive",
      });
    },
  });

  const getTierInfo = (tier: string) => {
    switch (tier) {
      case 'basic':
        return { name: 'Basic', icon: Music, color: 'text-green-400', bgColor: 'bg-green-500/20' };
      case 'pro':
        return { name: 'Pro', icon: Zap, color: 'text-purple-400', bgColor: 'bg-purple-500/20' };
      case 'studio':
        return { name: 'Studio', icon: Crown, color: 'text-amber-400', bgColor: 'bg-amber-500/20' };
      default:
        return { name: 'Free', icon: Music, color: 'text-gray-400', bgColor: 'bg-gray-500/20' };
    }
  };

  const tierInfo = getTierInfo(user?.subscriptionTier || 'free');
  const TierIcon = tierInfo.icon;
  const usagePercentage = usage ? Math.min((usage.retunesUsed / Math.max(usage.retunesLimit, 1)) * 100, 100) : 0;

  return (
    <div className="min-h-screen bg-background text-foreground">
      <NavigationHeader />

      <div className="container mx-auto px-4 py-8 max-w-4xl">
        <div className="flex items-center mb-8">
          <User className="w-8 h-8 text-primary mr-3" />
          <h1 className="text-3xl font-bold">Account Settings</h1>
        </div>

        <div className="grid gap-6">
          {/* Profile Information */}
          <Card data-testid="card-profile">
            <CardHeader>
              <CardTitle className="flex items-center">
                <User className="w-5 h-5 mr-2" />
                Profile Information
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="text-sm font-medium text-muted-foreground">Name</label>
                  <p className="text-lg" data-testid="text-user-name">
                    {user?.firstName && user?.lastName 
                      ? `${user.firstName} ${user.lastName}`
                      : user?.email?.split('@')[0] || 'User'
                    }
                  </p>
                </div>
                <div>
                  <label className="text-sm font-medium text-muted-foreground">Email</label>
                  <p className="text-lg" data-testid="text-user-email">{user?.email}</p>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Subscription Information */}
          <Card data-testid="card-subscription">
            <CardHeader>
              <CardTitle className="flex items-center justify-between">
                <div className="flex items-center">
                  <CreditCard className="w-5 h-5 mr-2" />
                  Subscription
                </div>
                <Badge className={`${tierInfo.bgColor} ${tierInfo.color} border-0`} data-testid="badge-tier">
                  <TierIcon className="w-4 h-4 mr-1" />
                  {tierInfo.name} Plan
                </Badge>
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-6">
              {/* Usage Information */}
              {usage && (
                <div>
                  <div className="flex items-center justify-between mb-3">
                    <h4 className="font-medium">Monthly Usage</h4>
                    <span className="text-sm text-muted-foreground" data-testid="text-usage-count">
                      {usage.retunesUsed} / {usage.retunesLimit === Infinity ? '∞' : usage.retunesLimit} retunes
                    </span>
                  </div>
                  {usage.retunesLimit !== Infinity && (
                    <>
                      <Progress value={usagePercentage} className="h-3 mb-2" data-testid="progress-usage" />
                      {usagePercentage > 80 && (
                        <p className="text-sm text-amber-400">
                          You're approaching your monthly limit. Consider upgrading for unlimited retunes.
                        </p>
                      )}
                    </>
                  )}
                </div>
              )}

              <Separator />

              {/* Studio Hub Access for Studio Users */}
              {user?.subscriptionTier === 'studio' && (
                <div className="mb-6">
                  <Button
                    onClick={() => setLocation("/studio")}
                    className="w-full bg-amber-600 hover:bg-amber-700 text-white"
                    data-testid="button-access-studio-hub"
                  >
                    <Sparkles className="w-4 h-4 mr-2" />
                    Access Studio Hub
                  </Button>
                  <p className="text-sm text-muted-foreground mt-2 text-center">
                    Your professional workspace for batch processing, advanced tools, and white-label features
                  </p>
                </div>
              )}

              {/* Subscription Management */}
              <div className="flex flex-col sm:flex-row gap-4">
                {user?.subscriptionTier !== 'free' ? (
                  <>
                    <Button
                      onClick={handleManageSubscription}
                      className="flex-1"
                      data-testid="button-manage-subscription"
                    >
                      <Settings className="w-4 h-4 mr-2" />
                      Manage Subscription
                    </Button>
                    <Button
                      variant="outline"
                      onClick={() => setLocation("/pricing")}
                      data-testid="button-view-plans"
                    >
                      View All Plans
                    </Button>
                    <Button
                      variant="outline"
                      onClick={() => syncSubscriptionMutation.mutate()}
                      disabled={syncSubscriptionMutation.isPending}
                      data-testid="button-sync-subscription"
                    >
                      {syncSubscriptionMutation.isPending ? "Syncing..." : "Sync Subscription"}
                    </Button>
                  </>
                ) : (
                  <Button
                    onClick={() => setLocation("/pricing")}
                    className="flex-1"
                    data-testid="button-upgrade"
                  >
                    <Crown className="w-4 h-4 mr-2" />
                    Upgrade Plan
                  </Button>
                )}
              </div>
            </CardContent>
          </Card>

          {/* Account Actions */}
          <Card data-testid="card-actions">
            <CardHeader>
              <CardTitle className="flex items-center">
                <Settings className="w-5 h-5 mr-2" />
                Account Actions
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                <Button
                  variant="outline"
                  onClick={() => logoutMutation.mutate()}
                  disabled={logoutMutation.isPending}
                  className="w-full sm:w-auto"
                  data-testid="button-logout"
                >
                  <LogOut className="w-4 h-4 mr-2" />
                  {logoutMutation.isPending ? "Logging Out..." : "Log Out"}
                </Button>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}