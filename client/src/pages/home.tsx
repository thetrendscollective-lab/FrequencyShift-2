import { NavigationHeader } from "@/components/NavigationHeader";
import { QuickFrequencySelector } from "@/components/QuickFrequencySelector";
import { useAuth } from "@/hooks/useAuth";
import { useQuery } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { Link } from "wouter";
import { 
  Music, 
  Upload, 
  Mic, 
  BookOpen, 
  TrendingUp, 
  Clock,
  Zap,
  Crown
} from "lucide-react";

export default function Home() {
  const { user } = useAuth();

  const { data: usage } = useQuery({
    queryKey: ["/api/usage"],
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

      <div className="container mx-auto px-4 py-8">
        {/* Welcome Section */}
        <div className="mb-12">
          <div className="flex items-center justify-between mb-6">
            <div>
              <h1 className="text-4xl font-bold mb-2">
                Welcome back, {user?.firstName || user?.email?.split('@')[0] || 'Frequency Explorer'}!
              </h1>
              <p className="text-muted-foreground text-lg">Ready to transform some frequencies?</p>
            </div>
            <div className="text-right">
              <Badge className={`${tierInfo.bgColor} ${tierInfo.color} border-0 text-sm px-3 py-1`} data-testid="badge-subscription-tier">
                <TierIcon className="w-4 h-4 mr-1" />
                {tierInfo.name} Plan
              </Badge>
            </div>
          </div>

          {/* Usage Overview */}
          {usage && usage.retunesLimit !== Infinity && (
            <Card className="mb-8">
              <CardContent className="p-6">
                <div className="flex items-center justify-between mb-4">
                  <h3 className="text-lg font-semibold">Monthly Usage</h3>
                  <span className="text-sm text-muted-foreground">
                    {usage.retunesUsed} / {usage.retunesLimit === Infinity ? '∞' : usage.retunesLimit} retunes
                  </span>
                </div>
                <Progress value={usagePercentage} className="h-3" />
                {usagePercentage > 80 && (
                  <p className="text-sm text-amber-400 mt-2">
                    You're approaching your monthly limit. Consider upgrading for unlimited access.
                  </p>
                )}
              </CardContent>
            </Card>
          )}
        </div>

        {/* Quick Actions */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-12">
          <Link href="/tuner">
            <Card className="cursor-pointer hover:border-primary/50 transition-colors group">
              <CardContent className="p-6 text-center">
                <div className="w-16 h-16 bg-primary/20 rounded-full flex items-center justify-center mx-auto mb-4 group-hover:bg-primary/30 transition-colors">
                  <Mic className="w-8 h-8 text-primary" />
                </div>
                <h3 className="font-semibold mb-2">Instrument Tuner</h3>
                <p className="text-sm text-muted-foreground">Tune to healing frequencies</p>
              </CardContent>
            </Card>
          </Link>

          <Link href="/retuner">
            <Card className="cursor-pointer hover:border-primary/50 transition-colors group">
              <CardContent className="p-6 text-center">
                <div className="w-16 h-16 bg-accent/20 rounded-full flex items-center justify-center mx-auto mb-4 group-hover:bg-accent/30 transition-colors">
                  <Upload className="w-8 h-8 text-accent" />
                </div>
                <h3 className="font-semibold mb-2">Song Retuner</h3>
                <p className="text-sm text-muted-foreground">Transform existing music</p>
              </CardContent>
            </Card>
          </Link>

          <Link href="/education">
            <Card className="cursor-pointer hover:border-primary/50 transition-colors group">
              <CardContent className="p-6 text-center">
                <div className="w-16 h-16 bg-green-500/20 rounded-full flex items-center justify-center mx-auto mb-4 group-hover:bg-green-500/30 transition-colors">
                  <BookOpen className="w-8 h-8 text-green-400" />
                </div>
                <h3 className="font-semibold mb-2">Learn & Explore</h3>
                <p className="text-sm text-muted-foreground">Discover frequency wisdom</p>
              </CardContent>
            </Card>
          </Link>

          <Link href="/pricing">
            <Card className="cursor-pointer hover:border-primary/50 transition-colors group">
              <CardContent className="p-6 text-center">
                <div className="w-16 h-16 bg-amber-500/20 rounded-full flex items-center justify-center mx-auto mb-4 group-hover:bg-amber-500/30 transition-colors">
                  <TrendingUp className="w-8 h-8 text-amber-400" />
                </div>
                <h3 className="font-semibold mb-2">Upgrade Plan</h3>
                <p className="text-sm text-muted-foreground">Unlock more features</p>
              </CardContent>
            </Card>
          </Link>
        </div>

        <QuickFrequencySelector />

        {/* Recent Activity */}
        <div className="mt-16">
          <h2 className="text-2xl font-bold mb-6">Recent Activity</h2>
          <Card>
            <CardContent className="p-6">
              <div className="flex items-center justify-center py-12 text-center">
                <div>
                  <Clock className="w-12 h-12 text-muted-foreground mx-auto mb-4" />
                  <h3 className="text-lg font-semibold mb-2">No Activity Yet</h3>
                  <p className="text-muted-foreground mb-4">Start by tuning an instrument or uploading a song to see your activity here.</p>
                  <div className="flex gap-3 justify-center">
                    <Link href="/tuner">
                      <Button variant="outline" data-testid="button-start-tuning">
                        <Mic className="w-4 h-4 mr-2" />
                        Start Tuning
                      </Button>
                    </Link>
                    <Link href="/retuner">
                      <Button data-testid="button-upload-song">
                        <Upload className="w-4 h-4 mr-2" />
                        Upload Song
                      </Button>
                    </Link>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
