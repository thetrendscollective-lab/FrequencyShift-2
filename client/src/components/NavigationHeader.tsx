import { Link, useLocation } from "wouter";
import { useAuth } from "@/hooks/useAuth";
import { Button } from "@/components/ui/button";
import { Music, Menu, User, Crown } from "lucide-react";
import { useState } from "react";
import { useMutation } from "@tanstack/react-query";
import { Sheet, SheetContent, SheetTrigger } from "@/components/ui/sheet";
import { AuthModals } from "@/components/AuthModals";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";

export function NavigationHeader() {
  const { isAuthenticated, user } = useAuth();
  const [location] = useLocation();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [showLoginModal, setShowLoginModal] = useState(false);
  const [showSignupModal, setShowSignupModal] = useState(false);
  const { toast } = useToast();

  const navigation = [
    { name: "Tuner", href: "/tuner", id: "tuner" },
    { name: "Retuner", href: "/retuner", id: "retuner" },
    ...(user?.subscriptionTier === 'studio' ? [{ name: "Studio Hub", href: "/studio", id: "studio" }] : []),
    { name: "Learn", href: "/education", id: "education" },
    { name: "Pricing", href: "/pricing", id: "pricing" },
  ];

  // Logout mutation
  const logoutMutation = useMutation({
    mutationFn: async () => {
      const response = await apiRequest("POST", "/api/auth/logout");
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/auth/user"] });
      toast({
        title: "Signed out",
        description: "You've been successfully signed out.",
      });
    },
    onError: (error: Error) => {
      toast({
        title: "Logout Failed",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  const handleLogout = () => {
    logoutMutation.mutate();
  };

  const openLoginModal = () => {
    setShowLoginModal(true);
    setShowSignupModal(false);
    setMobileMenuOpen(false); // Close mobile menu when opening auth modal
  };

  const openSignupModal = () => {
    setShowSignupModal(true);
    setShowLoginModal(false);
    setMobileMenuOpen(false); // Close mobile menu when opening auth modal
  };

  const closeLoginModal = () => setShowLoginModal(false);
  const closeSignupModal = () => setShowSignupModal(false);

  const switchToSignup = () => {
    setShowLoginModal(false);
    setShowSignupModal(true);
  };

  const switchToLogin = () => {
    setShowSignupModal(false);
    setShowLoginModal(true);
  };

  return (
    <header className="sticky top-0 z-50 bg-background/80 backdrop-blur-xl border-b border-border">
      <div className="container mx-auto px-4 py-4">
        <nav className="flex items-center justify-between">
          <Link href="/">
            <div className="flex items-center space-x-2 cursor-pointer" data-testid="link-home">
              <div className="w-8 h-8 bg-gradient-to-br from-primary to-accent rounded-lg flex items-center justify-center">
                <Music className="w-5 h-5 text-primary-foreground" />
              </div>
              <span className="text-xl font-bold">Frequency Shift</span>
            </div>
          </Link>

          {/* Desktop Navigation */}
          <div className="hidden md:flex items-center space-x-6">
            {navigation.map((item) => (
              <Link key={item.id} href={item.href}>
                <span
                  className={`hover:text-primary transition-colors cursor-pointer ${
                    location === item.href ? 'text-primary' : ''
                  }`}
                  data-testid={`link-${item.id}`}
                >
                  {item.name}
                </span>
              </Link>
            ))}
          </div>

          {/* Desktop Auth */}
          <div className="hidden md:flex items-center space-x-4">
            {isAuthenticated ? (
              <div className="flex items-center space-x-3">
                <div className="flex items-center space-x-2">
                  <User className="w-4 h-4" />
                  <span className="text-sm">{(user as any)?.email}</span>
                </div>
                {user?.subscriptionTier === 'studio' && (
                  <Link href="/account">
                    <Button variant="outline" size="sm" data-testid="button-account">
                      <Crown className="w-4 h-4 mr-2" />
                      Account
                    </Button>
                  </Link>
                )}
                <Button
                  variant="outline"
                  size="sm"
                  onClick={handleLogout}
                  data-testid="button-logout"
                  disabled={logoutMutation.isPending}
                >
                  {logoutMutation.isPending ? "Signing out..." : "Sign Out"}
                </Button>
              </div>
            ) : (
              <div className="flex items-center space-x-3">
                <Button
                  variant="outline"
                  onClick={openLoginModal}
                  data-testid="button-signin"
                >
                  Sign In
                </Button>
                <Button
                  onClick={openSignupModal}
                  data-testid="button-signup"
                >
                  Get Started
                </Button>
              </div>
            )}
          </div>

          {/* Mobile Menu */}
          <div className="md:hidden">
            <Sheet open={mobileMenuOpen} onOpenChange={setMobileMenuOpen}>
              <SheetTrigger asChild>
                <Button variant="ghost" size="sm" data-testid="button-mobile-menu">
                  <Menu className="w-6 h-6" />
                </Button>
              </SheetTrigger>
              <SheetContent>
                <div className="flex flex-col space-y-4 mt-8">
                  {navigation.map((item) => (
                    <Link key={item.id} href={item.href}>
                      <span
                        className={`block py-2 hover:text-primary transition-colors cursor-pointer ${
                          location === item.href ? 'text-primary' : ''
                        }`}
                        onClick={() => setMobileMenuOpen(false)}
                        data-testid={`link-mobile-${item.id}`}
                      >
                        {item.name}
                      </span>
                    </Link>
                  ))}
                  <div className="border-t border-border pt-4">
                    {isAuthenticated ? (
                      <div className="space-y-3">
                        <div className="flex items-center space-x-2">
                          <User className="w-4 h-4" />
                          <span className="text-sm">{(user as any)?.email}</span>
                        </div>
                        {user?.subscriptionTier === 'studio' && (
                          <Link href="/account">
                            <Button
                              variant="outline"
                              className="w-full"
                              onClick={() => setMobileMenuOpen(false)}
                              data-testid="button-mobile-account"
                            >
                              <Crown className="w-4 h-4 mr-2" />
                              Account
                            </Button>
                          </Link>
                        )}
                        <Button
                          variant="outline"
                          className="w-full"
                          onClick={handleLogout}
                          data-testid="button-mobile-logout"
                          disabled={logoutMutation.isPending}
                        >
                          {logoutMutation.isPending ? "Signing out..." : "Sign Out"}
                        </Button>
                      </div>
                    ) : (
                      <div className="space-y-3">
                        <Button
                          variant="outline"
                          className="w-full"
                          onClick={openLoginModal}
                          data-testid="button-mobile-signin"
                        >
                          Sign In
                        </Button>
                        <Button
                          className="w-full"
                          onClick={openSignupModal}
                          data-testid="button-mobile-signup"
                        >
                          Get Started
                        </Button>
                      </div>
                    )}
                  </div>
                </div>
              </SheetContent>
            </Sheet>
          </div>
        </nav>
      </div>
      
      <AuthModals
        showLoginModal={showLoginModal}
        showSignupModal={showSignupModal}
        onCloseLoginModal={closeLoginModal}
        onCloseSignupModal={closeSignupModal}
        onSwitchToSignup={switchToSignup}
        onSwitchToLogin={switchToLogin}
      />
    </header>
  );
}
