import { useState, useEffect } from "react";
import { NavigationHeader } from "@/components/NavigationHeader";
import { AuthModals } from "@/components/AuthModals";
import { useAuth } from "@/hooks/useAuth";
import { AudioTuner } from "@/lib/audioUtils";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { useToast } from "@/hooks/use-toast";
import { isUnauthorizedError } from "@/lib/authUtils";
import { frequencies, getFrequencyByValue } from "@/lib/frequencyData";
import { Mic, MicOff, Settings, Music, Crown, UserPlus } from "lucide-react";
import { Link } from "wouter";

export default function Tuner() {
  const { isAuthenticated, isLoading, user } = useAuth();
  const { toast } = useToast();
  
  const [isListening, setIsListening] = useState(false);
  const [audioTuner] = useState(() => new AudioTuner());
  const [referenceFreq, setReferenceFreq] = useState(432);
  const [currentNote, setCurrentNote] = useState("A");
  const [currentFreq, setCurrentFreq] = useState(0);
  const [cents, setCents] = useState(0);
  const [tuningStatus, setTuningStatus] = useState("Ready to Tune");
  const [showLoginModal, setShowLoginModal] = useState(false);
  const [showSignupModal, setShowSignupModal] = useState(false);

  // Welcome message for anonymous users
  useEffect(() => {
    if (!isLoading && !isAuthenticated) {
      toast({
        title: "Try Our Free Tuner!",
        description: "You can tune to 432Hz and 444Hz frequencies. Sign up for access to all healing frequencies.",
      });
    }
  }, [isAuthenticated, isLoading, toast]);

  const getAvailableFrequencies = () => {
    const tier = user?.subscriptionTier || 'free';
    
    switch (tier) {
      case 'free':
        // Anonymous users can access 432Hz and 444Hz
        return frequencies.filter(f => [432, 444].includes(f.frequency));
      case 'basic':
        return frequencies.filter(f => [432, 444].includes(f.frequency));
      case 'pro':
      case 'studio':
        return frequencies.filter(f => f.frequency !== 440);
      default:
        // Default to free tier for anonymous users
        return frequencies.filter(f => [432, 444].includes(f.frequency));
    }
  };

  const availableFrequencies = getAvailableFrequencies();
  const selectedFreqInfo = getFrequencyByValue(referenceFreq);

  const getTierInfo = () => {
    const tier = user?.subscriptionTier || 'free';
    switch (tier) {
      case 'basic':
        return { name: 'Basic', color: 'text-green-400', bgColor: 'bg-green-500/20', icon: Mic };
      case 'pro':
        return { name: 'Pro', color: 'text-purple-400', bgColor: 'bg-purple-500/20', icon: Settings };
      case 'studio':
        return { name: 'Studio', color: 'text-amber-400', bgColor: 'bg-amber-500/20', icon: Settings };
      default:
        return { name: 'Free', color: 'text-gray-400', bgColor: 'bg-gray-500/20', icon: MicOff };
    }
  };

  const tierInfo = getTierInfo();
  const TierIcon = tierInfo.icon;

  const handleStartListening = async () => {
    try {
      await audioTuner.initialize();
      
      audioTuner.startListening((frequency, note, centsOffset) => {
        setCurrentFreq(frequency);
        setCurrentNote(note);
        setCents(centsOffset);
        
        // Calculate tuning status based on cents offset
        if (Math.abs(centsOffset) < 5) {
          setTuningStatus("In Tune");
        } else if (Math.abs(centsOffset) < 20) {
          setTuningStatus(centsOffset > 0 ? "Slightly Sharp" : "Slightly Flat");
        } else {
          setTuningStatus(centsOffset > 0 ? "Sharp" : "Flat");
        }
      });
      
      setIsListening(true);
      setTuningStatus("Listening...");
    } catch (error) {
      toast({
        title: "Microphone Error",
        description: "Unable to access microphone. Please check your browser permissions.",
        variant: "destructive",
      });
    }
  };

  const handleStopListening = () => {
    audioTuner.stopListening();
    setIsListening(false);
    setTuningStatus("Ready to Tune");
    setCurrentFreq(0);
    setCents(0);
  };

  const getTuningColor = () => {
    if (!isListening) return "text-muted-foreground";
    if (Math.abs(cents) < 5) return "text-green-400";
    if (Math.abs(cents) < 20) return "text-yellow-400";
    return "text-red-400";
  };

  const getMeterPosition = () => {
    // Convert cents to position (-50 to +50 cents maps to 0% to 100%)
    const clampedCents = Math.max(-50, Math.min(50, cents));
    return ((clampedCents + 50) / 100) * 100;
  };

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
        <div className="max-w-4xl mx-auto">
          <div className="text-center mb-12">
            <h1 className="text-4xl font-bold mb-4">Instrument Tuner</h1>
            <p className="text-muted-foreground text-lg">Tune your instruments to natural frequencies for enhanced harmony</p>
          </div>

          {/* Freemium Notice for Anonymous/Free Users */}
          {(!isAuthenticated || !user?.subscriptionTier || user.subscriptionTier === 'free') && (
            <Card className="mb-8 border-blue-500/50 bg-blue-500/5">
              <CardContent className="p-6">
                <div className="flex items-start gap-4">
                  <div className="w-10 h-10 bg-blue-500/20 rounded-full flex items-center justify-center flex-shrink-0">
                    <Music className="w-5 h-5 text-blue-400" />
                  </div>
                  <div className="flex-1">
                    <h3 className="text-lg font-semibold mb-2">
                      {!isAuthenticated ? "Try Our Free Tuner!" : "Free Tier - Limited Access"}
                    </h3>
                    <p className="text-muted-foreground mb-4">
                      {!isAuthenticated 
                        ? "Experience healing frequencies with 432Hz (Natural Harmony) and 444Hz (Angelic Resonance) - no account required!"
                        : "You have access to 432Hz and 444Hz frequencies. Upgrade for all Solfeggio frequencies and advanced features."
                      }
                    </p>
                    <div className="flex flex-wrap gap-3">
                      {!isAuthenticated && (
                        <Button 
                          onClick={() => setShowSignupModal(true)}
                          className="bg-primary hover:bg-primary/90"
                          data-testid="button-signup-free-tuner"
                        >
                          <UserPlus className="w-4 h-4 mr-2" />
                          Sign Up for More
                        </Button>
                      )}
                      <Link href="/pricing">
                        <Button variant="outline" data-testid="button-view-plans-tuner">
                          <Crown className="w-4 h-4 mr-2" />
                          View All Plans
                        </Button>
                      </Link>
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>
          )}

          {/* Main Tuner Interface */}
          <Card className="bg-card border border-border">
            <CardContent className="p-8">
                {/* Subscription Tier Display */}
                <div className="flex items-center justify-between mb-8">
                  <Badge className={`${tierInfo.bgColor} ${tierInfo.color} border-0`} data-testid="badge-tuner-tier">
                    <TierIcon className="w-4 h-4 mr-1" />
                    {tierInfo.name} Plan
                  </Badge>
                  <Link href="/pricing">
                    <Button variant="outline" size="sm" data-testid="button-upgrade-tier">
                      <Settings className="w-4 h-4 mr-2" />
                      Manage Plan
                    </Button>
                  </Link>
                </div>

                {/* Frequency Selection */}
                <div className="mb-8">
                  <label className="block text-sm font-medium mb-4">Select Reference Frequency</label>
                  <Select value={referenceFreq.toString()} onValueChange={(value) => setReferenceFreq(parseInt(value))}>
                    <SelectTrigger className="w-full" data-testid="select-reference-frequency">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {availableFrequencies.map((freq) => (
                        <SelectItem key={freq.frequency} value={freq.frequency.toString()}>
                          {freq.frequency} Hz - {freq.name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  {selectedFreqInfo && (
                    <p className="text-sm text-muted-foreground mt-2">{selectedFreqInfo.description}</p>
                  )}
                </div>

                {/* Tuner Display */}
                <div className="text-center mb-8">
                  <div className="bg-background rounded-xl p-8 mb-6">
                    <div className="text-6xl font-bold mb-2 text-primary" data-testid="text-tuner-note">
                      {currentNote}
                    </div>
                    <div className="text-2xl text-muted-foreground mb-4" data-testid="text-tuner-frequency">
                      {currentFreq > 0 ? `${currentFreq.toFixed(1)} Hz` : `${referenceFreq}.0 Hz`}
                    </div>
                    
                    {/* Tuning Meter */}
                    <div className="relative h-4 bg-secondary rounded-full mb-4 overflow-hidden">
                      <div className="absolute inset-0 flex items-center justify-center">
                        <div className="w-1 h-6 bg-foreground rounded-full"></div>
                      </div>
                      <div className="h-full bg-gradient-to-r from-red-500 via-yellow-500 via-green-500 via-yellow-500 to-red-500"></div>
                      {/* Tuning indicator */}
                      <div 
                        className="absolute top-0 h-full w-2 bg-background border-2 border-foreground rounded transition-all duration-200" 
                        style={{left: `calc(${getMeterPosition()}% - 4px)`}}
                      ></div>
                    </div>
                    
                    <div className={`text-lg font-medium ${getTuningColor()}`} data-testid="text-tuning-status">
                      {tuningStatus}
                    </div>
                    
                    {cents !== 0 && isListening && (
                      <div className="text-sm text-muted-foreground mt-2" data-testid="text-cents-offset">
                        {cents > 0 ? '+' : ''}{cents} cents
                      </div>
                    )}
                  </div>

                  {!isListening ? (
                    <Button 
                      className="bg-primary hover:bg-primary/90 text-primary-foreground px-8 py-4 text-lg font-semibold"
                      onClick={handleStartListening}
                      data-testid="button-start-listening"
                    >
                      <Mic className="w-5 h-5 mr-2" />
                      Start Tuning
                    </Button>
                  ) : (
                    <Button 
                      variant="destructive"
                      className="px-8 py-4 text-lg font-semibold"
                      onClick={handleStopListening}
                      data-testid="button-stop-listening"
                    >
                      <MicOff className="w-5 h-5 mr-2" />
                      Stop Tuning
                    </Button>
                  )}
                </div>

                {/* Instructions */}
                <div className="bg-muted/50 rounded-lg p-6">
                  <h4 className="font-semibold mb-3">How to Use:</h4>
                  <ol className="space-y-2 text-sm text-muted-foreground">
                    <li>1. Select your desired reference frequency above</li>
                    <li>2. Click "Start Tuning" and allow microphone access</li>
                    <li>3. Play a single note on your instrument</li>
                    <li>4. Adjust your instrument until the meter shows "In Tune"</li>
                    <li>5. Repeat for each string/note you want to tune</li>
                  </ol>
                </div>
              </CardContent>
            </Card>
        </div>
      </div>

      {/* Auth Modals */}
      <AuthModals
        showLoginModal={showLoginModal}
        showSignupModal={showSignupModal}
        onCloseLoginModal={() => setShowLoginModal(false)}
        onCloseSignupModal={() => setShowSignupModal(false)}
        onSwitchToSignup={() => {
          setShowLoginModal(false);
          setShowSignupModal(true);
        }}
        onSwitchToLogin={() => {
          setShowSignupModal(false);
          setShowLoginModal(true);
        }}
      />
    </div>
  );
}
