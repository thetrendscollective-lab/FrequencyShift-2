import { useState } from "react";
import { NavigationHeader } from "@/components/NavigationHeader";
import { AuthModals } from "@/components/AuthModals";
import { QuickFrequencySelector } from "@/components/QuickFrequencySelector";
import { FrequencyCard } from "@/components/FrequencyCard";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { frequencies, getSolfeggioFrequencies } from "@/lib/frequencyData";
import { 
  Music, 
  PlayCircle, 
  Upload, 
  Mic, 
  Zap, 
  Crown, 
  Check, 
  X,
  AlertTriangle,
  Leaf,
  Twitter,
  Facebook,
  Instagram
} from "lucide-react";

export default function Landing() {
  const solfeggioFreqs = getSolfeggioFrequencies();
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

  return (
    <div className="min-h-screen bg-background text-foreground">
      <NavigationHeader />

      {/* Hero Section */}
      <section className="relative py-20 overflow-hidden">
        <div className="absolute inset-0 opacity-20">
          <div className="audio-wave h-full w-full"></div>
        </div>
        
        <div className="container mx-auto px-4 relative">
          <div className="text-center max-w-4xl mx-auto">
            <h1 className="text-5xl md:text-7xl font-bold mb-6 bg-gradient-to-r from-primary via-accent to-primary bg-clip-text text-transparent">
              Transform Your Sound
            </h1>
            <p className="text-xl md:text-2xl text-muted-foreground mb-8 leading-relaxed">
              Discover the healing power of natural frequencies. Tune away from 440Hz and embrace harmony with 432Hz, 444Hz, and the sacred Solfeggio frequencies.
            </p>
            <div className="flex flex-col sm:flex-row gap-4 justify-center items-center">
              <Button 
                size="lg"
                className="bg-primary hover:bg-primary/90 text-primary-foreground px-8 py-4 text-lg font-semibold transition-all transform hover:scale-105"
                onClick={openSignupModal}
                data-testid="button-start-trial"
              >
                Start Free Trial
              </Button>
              <Button 
                variant="outline"
                size="lg"
                className="border border-border hover:bg-card text-foreground px-8 py-4 text-lg font-semibold"
                onClick={() => window.location.href = '/education'}
                data-testid="button-try-demo"
              >
                <PlayCircle className="w-5 h-5 mr-2" />
                Try Demo
              </Button>
            </div>
          </div>
        </div>
      </section>

      <QuickFrequencySelector />

      {/* Instrument Tuner Section */}
      <section className="py-20">
        <div className="container mx-auto px-4">
          <div className="max-w-4xl mx-auto">
            <div className="text-center mb-12">
              <h2 className="text-4xl font-bold mb-4">Instrument Tuner</h2>
              <p className="text-muted-foreground text-lg">Tune your instruments to natural frequencies for enhanced harmony</p>
            </div>

            <Card className="bg-card border border-border">
              <CardContent className="p-8">
                {/* Frequency Selection */}
                <div className="mb-8">
                  <label className="block text-sm font-medium mb-4">Select Reference Frequency</label>
                  <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                    <Button 
                      className="bg-amber-500/20 border-2 border-amber-500 text-amber-300 py-3 px-4 font-semibold"
                      data-testid="button-freq-432"
                    >
                      432 Hz
                    </Button>
                    <Button 
                      variant="outline"
                      className="bg-secondary border border-border hover:border-slate-500 py-3 px-4 font-semibold"
                      data-testid="button-freq-444"
                    >
                      444 Hz
                    </Button>
                    <Button 
                      variant="outline"
                      className="bg-secondary border border-border hover:border-purple-500 py-3 px-4 font-semibold"
                      data-testid="button-freq-solfeggio"
                    >
                      Solfeggio
                    </Button>
                    <Button 
                      variant="outline"
                      className="bg-secondary border border-border hover:border-blue-500 py-3 px-4 font-semibold"
                      data-testid="button-freq-custom"
                    >
                      Custom
                    </Button>
                  </div>
                </div>

                {/* Tuner Display */}
                <div className="text-center mb-8">
                  <div className="bg-background rounded-xl p-8 mb-6">
                    <div className="text-6xl font-bold mb-2 text-primary" data-testid="text-current-note">A</div>
                    <div className="text-2xl text-muted-foreground mb-4" data-testid="text-current-frequency">432.0 Hz</div>
                    
                    {/* Tuning Meter */}
                    <div className="relative h-4 bg-secondary rounded-full mb-4 overflow-hidden">
                      <div className="absolute inset-0 flex items-center justify-center">
                        <div className="w-1 h-6 bg-foreground rounded-full"></div>
                      </div>
                      <div className="h-full bg-gradient-to-r from-red-500 via-yellow-500 via-green-500 via-yellow-500 to-red-500"></div>
                      <div className="absolute top-0 h-full w-2 bg-background border-2 border-foreground rounded transition-all duration-200" style={{left: "calc(50% - 4px)"}}></div>
                    </div>
                    
                    <div className="text-lg font-medium text-green-400" data-testid="text-tuning-status">Ready to Tune</div>
                  </div>

                  <Button 
                    className="bg-primary hover:bg-primary/90 text-primary-foreground px-8 py-4 text-lg font-semibold"
                    onClick={() => window.location.href = '/tuner'}
                    data-testid="button-start-tuning"
                  >
                    <Mic className="w-5 h-5 mr-2" />
                    Start Tuning
                  </Button>
                </div>
              </CardContent>
            </Card>
          </div>
        </div>
      </section>

      {/* Song Retuner Section */}
      <section className="py-20 bg-card/30">
        <div className="container mx-auto px-4">
          <div className="max-w-4xl mx-auto">
            <div className="text-center mb-12">
              <h2 className="text-4xl font-bold mb-4">Song Retuner</h2>
              <p className="text-muted-foreground text-lg">Transform any song from 440Hz to healing frequencies</p>
            </div>

            <Card className="bg-card border border-border">
              <CardContent className="p-8">
                {/* Upload Area */}
                <div className="mb-8">
                  <div 
                    className="border-2 border-dashed border-border rounded-xl p-12 text-center hover:border-primary/50 transition-colors cursor-pointer group"
                    onClick={() => window.location.href = '/retuner'}
                    data-testid="button-upload-song"
                  >
                    <div className="w-16 h-16 bg-primary/20 rounded-full flex items-center justify-center mx-auto mb-4 group-hover:bg-primary/30 transition-colors">
                      <Upload className="w-8 h-8 text-primary" />
                    </div>
                    <h3 className="text-xl font-semibold mb-2">Upload Your Song</h3>
                    <p className="text-muted-foreground mb-4">Click here to upload your MP3 or WAV file</p>
                    <p className="text-sm text-muted-foreground">Supported formats: MP3, WAV, M4A, AAC (max 50MB)</p>
                  </div>
                </div>

                {/* Target Frequency Selection */}
                <div className="mb-8">
                  <label className="block text-sm font-medium mb-4">Convert to Frequency</label>
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    <div className="bg-amber-500/10 border-2 border-amber-500 rounded-lg p-4 cursor-pointer hover:bg-amber-500/20 transition-colors">
                      <div className="text-center">
                        <div className="text-2xl font-bold text-amber-400 mb-2">432 Hz</div>
                        <div className="text-sm text-muted-foreground">Natural Harmony</div>
                      </div>
                    </div>
                    <div className="bg-secondary border border-border rounded-lg p-4 cursor-pointer hover:border-slate-500 transition-colors">
                      <div className="text-center">
                        <div className="text-2xl font-bold text-slate-400 mb-2">444 Hz</div>
                        <div className="text-sm text-muted-foreground">Angelic Resonance</div>
                      </div>
                    </div>
                    <div className="bg-secondary border border-border rounded-lg p-4 cursor-pointer hover:border-purple-500 transition-colors">
                      <div className="text-center">
                        <div className="text-2xl font-bold text-purple-400 mb-2">Solfeggio</div>
                        <div className="text-sm text-muted-foreground">Sacred Frequencies</div>
                      </div>
                    </div>
                  </div>
                </div>

                <div className="text-center">
                  <Button 
                    className="bg-primary hover:bg-primary/90 text-primary-foreground px-8 py-4 text-lg font-semibold"
                    onClick={() => window.location.href = '/api/login'}
                    data-testid="button-start-conversion"
                  >
                    Start Conversion
                  </Button>
                  <p className="text-sm text-muted-foreground mt-4">
                    Sign up for free to start transforming your music
                  </p>
                </div>
              </CardContent>
            </Card>
          </div>
        </div>
      </section>

      {/* Education Section */}
      <section className="py-20">
        <div className="container mx-auto px-4">
          <div className="text-center mb-16">
            <h2 className="text-4xl font-bold mb-4">Learn About Frequencies</h2>
            <p className="text-muted-foreground text-lg max-w-3xl mx-auto">
              Discover the science and spirituality behind different tuning frequencies and their effects on mind, body, and spirit
            </p>
          </div>

          {/* 440Hz vs Natural Frequencies Comparison */}
          <div className="mb-16">
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 max-w-6xl mx-auto">
              {/* 440Hz - Harmful */}
              <Card className="border-2 border-red-500/30">
                <CardContent className="p-8">
                  <div className="flex items-center gap-4 mb-6">
                    <div className="w-12 h-12 bg-red-500/20 rounded-full flex items-center justify-center">
                      <AlertTriangle className="w-6 h-6 text-red-400" />
                    </div>
                    <div>
                      <h3 className="text-2xl font-bold text-red-400">440 Hz</h3>
                      <p className="text-muted-foreground">Standard Tuning</p>
                    </div>
                  </div>
                  <p className="text-card-foreground mb-6 leading-relaxed">
                    Adopted as the international standard in 1955, 440 Hz is considered by many to create dissonance, agitation, and imbalance in the human energy field. Critics suggest it pulls people away from natural harmony.
                  </p>
                  <div className="space-y-3 mb-6">
                    <div className="flex items-center gap-3">
                      <X className="w-4 h-4 text-red-400" />
                      <span className="text-sm">Creates tension and anxiety</span>
                    </div>
                    <div className="flex items-center gap-3">
                      <X className="w-4 h-4 text-red-400" />
                      <span className="text-sm">Disconnects from natural resonance</span>
                    </div>
                    <div className="flex items-center gap-3">
                      <X className="w-4 h-4 text-red-400" />
                      <span className="text-sm">Artificial standard</span>
                    </div>
                  </div>
                  <Button 
                    className="w-full bg-red-500/20 hover:bg-red-500/30 border border-red-500/50 text-red-300"
                    variant="outline"
                    data-testid="button-play-440"
                  >
                    <PlayCircle className="w-4 h-4 mr-2" />
                    Listen to 440 Hz
                  </Button>
                </CardContent>
              </Card>

              {/* Natural Frequencies */}
              <Card className="border-2 border-green-500/30">
                <CardContent className="p-8">
                  <div className="flex items-center gap-4 mb-6">
                    <div className="w-12 h-12 bg-green-500/20 rounded-full flex items-center justify-center">
                      <Leaf className="w-6 h-6 text-green-400" />
                    </div>
                    <div>
                      <h3 className="text-2xl font-bold text-green-400">Natural Frequencies</h3>
                      <p className="text-muted-foreground">432 Hz, 444 Hz & Solfeggio</p>
                    </div>
                  </div>
                  <p className="text-card-foreground mb-6 leading-relaxed">
                    These frequencies align with Earth's natural resonance and cosmic harmony. Used in ancient traditions and shown to promote relaxation, creativity, and spiritual connection.
                  </p>
                  <div className="space-y-3 mb-6">
                    <div className="flex items-center gap-3">
                      <Check className="w-4 h-4 text-green-400" />
                      <span className="text-sm">Promotes peace and balance</span>
                    </div>
                    <div className="flex items-center gap-3">
                      <Check className="w-4 h-4 text-green-400" />
                      <span className="text-sm">Aligns with natural resonance</span>
                    </div>
                    <div className="flex items-center gap-3">
                      <Check className="w-4 h-4 text-green-400" />
                      <span className="text-sm">Enhanced creativity and healing</span>
                    </div>
                  </div>
                  <Button 
                    className="w-full bg-green-500/20 hover:bg-green-500/30 border border-green-500/50 text-green-300"
                    variant="outline"
                    data-testid="button-play-natural"
                  >
                    <PlayCircle className="w-4 h-4 mr-2" />
                    Experience Natural Frequencies
                  </Button>
                </CardContent>
              </Card>
            </div>
          </div>

          {/* Solfeggio Frequencies Grid */}
          <div className="mb-16">
            <h3 className="text-3xl font-bold text-center mb-12">Sacred Solfeggio Frequencies</h3>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 max-w-7xl mx-auto">
              {solfeggioFreqs.map((frequency) => (
                <FrequencyCard key={frequency.frequency} frequency={frequency} />
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* Pricing Section */}
      <section className="py-20 bg-card/30">
        <div className="container mx-auto px-4">
          <div className="text-center mb-16">
            <h2 className="text-4xl font-bold mb-4">Choose Your Frequency</h2>
            <p className="text-muted-foreground text-lg">Start your journey to natural harmony with the perfect plan for you</p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-8 max-w-6xl mx-auto">
            {/* Basic Plan */}
            <Card className="relative hover:scale-105 transition-transform border-green-500">
              <CardContent className="p-8">
                <div className="text-center mb-8">
                  <div className="w-16 h-16 bg-green-500/20 rounded-full flex items-center justify-center mx-auto mb-4">
                    <Music className="w-8 h-8 text-green-400" />
                  </div>
                  <h3 className="text-2xl font-bold mb-2">Basic</h3>
                  <div className="text-4xl font-bold mb-2">$2.99<span className="text-lg text-muted-foreground">/month</span></div>
                  <p className="text-muted-foreground">Perfect for getting started</p>
                </div>

                <div className="space-y-4 mb-8">
                  <div className="flex items-center gap-3">
                    <Check className="w-5 h-5 text-green-400" />
                    <span>Access to education content</span>
                  </div>
                  <div className="flex items-center gap-3">
                    <Check className="w-5 h-5 text-green-400" />
                    <span>Basic tuner (432 & 444 Hz)</span>
                  </div>
                  <div className="flex items-center gap-3">
                    <Check className="w-5 h-5 text-green-400" />
                    <span>5 song retunes per month</span>
                  </div>
                  <div className="flex items-center gap-3">
                    <Check className="w-5 h-5 text-green-400" />
                    <span>Basic audio recording</span>
                  </div>
                </div>

                <Button 
                  className="w-full bg-green-500 hover:bg-green-500/90 text-white font-semibold"
                  onClick={() => window.location.href = '/api/login'}
                  data-testid="button-subscribe-basic"
                >
                  Start Free Trial
                </Button>
              </CardContent>
            </Card>

            {/* Pro Plan */}
            <Card className="relative hover:scale-105 transition-transform border-purple-500">
              <div className="absolute -top-3 left-1/2 transform -translate-x-1/2">
                <Badge className="bg-purple-500 text-white px-4 py-1">Most Popular</Badge>
              </div>
              <CardContent className="p-8">
                <div className="text-center mb-8">
                  <div className="w-16 h-16 bg-purple-500/20 rounded-full flex items-center justify-center mx-auto mb-4">
                    <Zap className="w-8 h-8 text-purple-400" />
                  </div>
                  <h3 className="text-2xl font-bold mb-2">Pro</h3>
                  <div className="text-4xl font-bold mb-2">$9.99<span className="text-lg text-muted-foreground">/month</span></div>
                  <p className="text-muted-foreground">For serious practitioners</p>
                </div>

                <div className="space-y-4 mb-8">
                  <div className="flex items-center gap-3">
                    <Check className="w-5 h-5 text-purple-400" />
                    <span>Everything in Basic</span>
                  </div>
                  <div className="flex items-center gap-3">
                    <Check className="w-5 h-5 text-purple-400" />
                    <span>All Solfeggio frequencies</span>
                  </div>
                  <div className="flex items-center gap-3">
                    <Check className="w-5 h-5 text-purple-400" />
                    <span>50 song retunes per month</span>
                  </div>
                  <div className="flex items-center gap-3">
                    <Check className="w-5 h-5 text-purple-400" />
                    <span>Longer audio file support</span>
                  </div>
                  <div className="flex items-center gap-3">
                    <Check className="w-5 h-5 text-purple-400" />
                    <span>Advanced recording tools</span>
                  </div>
                </div>

                <Button 
                  className="w-full bg-purple-500 hover:bg-purple-500/90 text-white font-semibold"
                  onClick={() => window.location.href = '/api/login'}
                  data-testid="button-subscribe-pro"
                >
                  Start Free Trial
                </Button>
              </CardContent>
            </Card>

            {/* Studio Plan */}
            <Card className="relative hover:scale-105 transition-transform border-amber-500">
              <CardContent className="p-8">
                <div className="text-center mb-8">
                  <div className="w-16 h-16 bg-amber-500/20 rounded-full flex items-center justify-center mx-auto mb-4">
                    <Crown className="w-8 h-8 text-amber-400" />
                  </div>
                  <h3 className="text-2xl font-bold mb-2">Studio</h3>
                  <div className="text-4xl font-bold mb-2">$29.99<span className="text-lg text-muted-foreground">/month</span></div>
                  <p className="text-muted-foreground">Professional grade tools</p>
                </div>

                <div className="space-y-4 mb-8">
                  <div className="flex items-center gap-3">
                    <Check className="w-5 h-5 text-amber-400" />
                    <span>Everything in Pro</span>
                  </div>
                  <div className="flex items-center gap-3">
                    <Check className="w-5 h-5 text-amber-400" />
                    <span>Unlimited uploads & retunes</span>
                  </div>
                  <div className="flex items-center gap-3">
                    <Check className="w-5 h-5 text-amber-400" />
                    <span>Batch processing</span>
                  </div>
                  <div className="flex items-center gap-3">
                    <Check className="w-5 h-5 text-amber-400" />
                    <span>Studio-level tools & presets</span>
                  </div>
                  <div className="flex items-center gap-3">
                    <Check className="w-5 h-5 text-amber-400" />
                    <span>Shareable links & folders</span>
                  </div>
                </div>

                <Button 
                  className="w-full bg-amber-500 hover:bg-amber-500/90 text-white font-semibold"
                  onClick={() => window.location.href = '/api/login'}
                  data-testid="button-subscribe-studio"
                >
                  Start Free Trial
                </Button>
              </CardContent>
            </Card>
          </div>

          <div className="text-center mt-12">
            <p className="text-muted-foreground mb-4">All plans include a 7-day free trial • Cancel anytime</p>
            <Button variant="link" className="text-primary hover:text-primary/80" data-testid="link-compare-features">
              Compare all features →
            </Button>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="bg-background border-t border-border py-12">
        <div className="container mx-auto px-4">
          <div className="grid grid-cols-1 md:grid-cols-4 gap-8">
            <div>
              <div className="flex items-center space-x-2 mb-4">
                <div className="w-8 h-8 bg-gradient-to-br from-primary to-accent rounded-lg flex items-center justify-center">
                  <Music className="w-5 h-5 text-primary-foreground" />
                </div>
                <span className="text-xl font-bold">Frequency Shift</span>
              </div>
              <p className="text-muted-foreground mb-4">Transform your sound and harmonize with natural frequencies.</p>
              <div className="flex space-x-4">
                <a href="#" className="text-muted-foreground hover:text-foreground transition-colors" data-testid="link-twitter">
                  <Twitter className="w-5 h-5" />
                </a>
                <a href="#" className="text-muted-foreground hover:text-foreground transition-colors" data-testid="link-facebook">
                  <Facebook className="w-5 h-5" />
                </a>
                <a href="#" className="text-muted-foreground hover:text-foreground transition-colors" data-testid="link-instagram">
                  <Instagram className="w-5 h-5" />
                </a>
              </div>
            </div>
            <div>
              <h4 className="font-semibold mb-4">Features</h4>
              <ul className="space-y-2 text-muted-foreground">
                <li><a href="#" className="hover:text-foreground transition-colors" data-testid="link-tuner-feature">Instrument Tuner</a></li>
                <li><a href="#" className="hover:text-foreground transition-colors" data-testid="link-retuner-feature">Song Retuner</a></li>
                <li><a href="#" className="hover:text-foreground transition-colors" data-testid="link-creation-feature">Music Creation</a></li>
                <li><a href="#" className="hover:text-foreground transition-colors" data-testid="link-education-feature">Education Hub</a></li>
              </ul>
            </div>
            <div>
              <h4 className="font-semibold mb-4">Support</h4>
              <ul className="space-y-2 text-muted-foreground">
                <li><a href="#" className="hover:text-foreground transition-colors" data-testid="link-help">Help Center</a></li>
                <li><a href="#" className="hover:text-foreground transition-colors" data-testid="link-contact">Contact Us</a></li>
                <li><a href="#" className="hover:text-foreground transition-colors" data-testid="link-community">Community</a></li>
                <li><a href="#" className="hover:text-foreground transition-colors" data-testid="link-faq">FAQ</a></li>
              </ul>
            </div>
            <div>
              <h4 className="font-semibold mb-4">Company</h4>
              <ul className="space-y-2 text-muted-foreground">
                <li><a href="#" className="hover:text-foreground transition-colors" data-testid="link-about">About</a></li>
                <li><a href="#" className="hover:text-foreground transition-colors" data-testid="link-privacy">Privacy Policy</a></li>
                <li><a href="#" className="hover:text-foreground transition-colors" data-testid="link-terms">Terms of Service</a></li>
                <li><a href="#" className="hover:text-foreground transition-colors" data-testid="link-pricing-footer">Pricing</a></li>
              </ul>
            </div>
          </div>
          <div className="border-t border-border pt-8 mt-8 text-center text-muted-foreground">
            <p>&copy; 2024 Frequency Shift. A Trends Collective Company. Shift Your Frequency, Shift Your Life. All Rights Reserved.</p>
          </div>
        </div>
      </footer>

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
