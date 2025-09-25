import { Switch, Route } from "wouter";
import { queryClient } from "./lib/queryClient";
import { QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import { useAuth } from "@/hooks/useAuth";
import NotFound from "@/pages/not-found";
import Landing from "@/pages/landing";
import Home from "@/pages/home";
import Tuner from "@/pages/tuner";
import Retuner from "@/pages/retuner";
import Education from "@/pages/education";
import Pricing from "@/pages/pricing";
import Subscribe from "@/pages/subscribe";
import Success from "@/pages/success";
import Cancel from "@/pages/cancel";
import Login from "@/pages/login";
import Signup from "@/pages/signup";
import Account from "@/pages/account";
import Studio from "@/pages/studio";

function Router() {
  const { isAuthenticated, isLoading } = useAuth();

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <div className="animate-spin w-8 h-8 border-4 border-primary border-t-transparent rounded-full" />
      </div>
    );
  }

  return (
    <Switch>
      {/* Routes available to everyone */}
      <Route path="/education" component={Education} />
      <Route path="/pricing" component={Pricing} />
      <Route path="/tuner" component={Tuner} />
      <Route path="/retuner" component={Retuner} />
      <Route path="/success" component={Success} />
      <Route path="/cancel" component={Cancel} />
      <Route path="/login" component={Login} />
      <Route path="/signup" component={Signup} />
      <Route path="/account" component={Account} />
      <Route path="/studio" component={Studio} />
      
      {/* Authenticated-only routes */}
      {isAuthenticated && (
        <Route path="/subscribe" component={Subscribe} />
      )}
      
      {/* Root route based on authentication */}
      <Route path="/">
        {() => (isAuthenticated ? <Home /> : <Landing />)}
      </Route>
      
      {/* 404 fallback - must be last */}
      <Route component={NotFound} />
    </Switch>
  );
}

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <TooltipProvider>
        <div className="dark">
          <Toaster />
          <Router />
        </div>
      </TooltipProvider>
    </QueryClientProvider>
  );
}

export default App;
