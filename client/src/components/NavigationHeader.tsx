import { Link, useLocation } from "wouter";
import { useAuth } from "@/hooks/useAuth";
import { Button } from "@/components/ui/button";
import { Music, Menu, User } from "lucide-react";
import { useState } from "react";
import { Sheet, SheetContent, SheetTrigger } from "@/components/ui/sheet";

export function NavigationHeader() {
  const { isAuthenticated, user } = useAuth();
  const [location] = useLocation();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const navigation = [
    { name: "Tuner", href: "/tuner", id: "tuner" },
    { name: "Retuner", href: "/retuner", id: "retuner" },
    { name: "Learn", href: "/education", id: "education" },
    { name: "Pricing", href: "/pricing", id: "pricing" },
  ];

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
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => window.location.href = '/api/logout'}
                  data-testid="button-logout"
                >
                  Sign Out
                </Button>
              </div>
            ) : (
              <Button
                onClick={() => window.location.href = '/api/login'}
                data-testid="button-signin"
              >
                Sign In
              </Button>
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
                        <Button
                          variant="outline"
                          className="w-full"
                          onClick={() => window.location.href = '/api/logout'}
                          data-testid="button-mobile-logout"
                        >
                          Sign Out
                        </Button>
                      </div>
                    ) : (
                      <Button
                        className="w-full"
                        onClick={() => window.location.href = '/api/login'}
                        data-testid="button-mobile-signin"
                      >
                        Sign In
                      </Button>
                    )}
                  </div>
                </div>
              </SheetContent>
            </Sheet>
          </div>
        </nav>
      </div>
    </header>
  );
}
