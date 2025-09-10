import { NavigationHeader } from "@/components/NavigationHeader";
import { FrequencyCard } from "@/components/FrequencyCard";
import { AudioPlayer } from "@/components/AudioPlayer";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { frequencies, getSolfeggioFrequencies, getNaturalFrequencies } from "@/lib/frequencyData";
import { useLocation } from "wouter";
import { 
  BookOpen, 
  Play, 
  AlertTriangle, 
  Leaf, 
  Heart, 
  Sparkles,
  CheckCircle,
  X,
  Clock,
  Users,
  Headphones,
  Music
} from "lucide-react";

export default function Education() {
  const [, setLocation] = useLocation();
  const solfeggioFreqs = getSolfeggioFrequencies();
  const naturalFreqs = getNaturalFrequencies();
  const harmfulFreq = frequencies.find(f => f.frequency === 440)!;

  return (
    <div className="min-h-screen bg-background text-foreground">
      <NavigationHeader />

      <div className="container mx-auto px-4 py-8">
        {/* Header */}
        <div className="text-center mb-16">
          <h1 className="text-4xl md:text-5xl font-bold mb-4 bg-gradient-to-r from-primary via-accent to-primary bg-clip-text text-transparent">
            Frequency Education Hub
          </h1>
          <p className="text-muted-foreground text-lg max-w-3xl mx-auto">
            Discover the science and spirituality behind different tuning frequencies and their profound effects on mind, body, and spirit
          </p>
        </div>

        {/* Main Content Tabs */}
        <Tabs defaultValue="overview" className="max-w-6xl mx-auto">
          <TabsList className="grid w-full grid-cols-4 mb-8" data-testid="tabs-education">
            <TabsTrigger value="overview">Overview</TabsTrigger>
            <TabsTrigger value="natural">Natural Frequencies</TabsTrigger>
            <TabsTrigger value="solfeggio">Solfeggio</TabsTrigger>
            <TabsTrigger value="comparison">Compare</TabsTrigger>
          </TabsList>

          {/* Overview Tab */}
          <TabsContent value="overview" className="space-y-12">
            {/* Introduction */}
            <Card>
              <CardContent className="p-8">
                <div className="flex items-center gap-4 mb-6">
                  <BookOpen className="w-8 h-8 text-primary" />
                  <h2 className="text-2xl font-bold">The Science of Sound Healing</h2>
                </div>
                <p className="text-card-foreground leading-relaxed mb-6">
                  For centuries, different cultures have recognized the profound impact of specific frequencies on human consciousness and well-being. 
                  Modern science is now validating what ancient wisdom has long understood: sound frequencies can influence our physical, 
                  emotional, and spiritual states.
                </p>
                <p className="text-card-foreground leading-relaxed">
                  The current musical standard of 440Hz, adopted in 1955, represents a departure from the natural harmonics that 
                  orchestras historically used. Many musicians, sound healers, and researchers advocate for returning to more 
                  natural frequencies that resonate with Earth's vibration and our biological rhythms.
                </p>
              </CardContent>
            </Card>

            {/* Historical Timeline */}
            <Card>
              <CardContent className="p-8">
                <h3 className="text-xl font-bold mb-6">Historical Timeline</h3>
                <div className="space-y-6">
                  <div className="flex items-start gap-4">
                    <div className="w-3 h-3 bg-primary rounded-full mt-2"></div>
                    <div>
                      <div className="font-semibold mb-1">Ancient Times</div>
                      <p className="text-sm text-muted-foreground">Sacred frequencies used in temples and healing ceremonies worldwide</p>
                    </div>
                  </div>
                  <div className="flex items-start gap-4">
                    <div className="w-3 h-3 bg-accent rounded-full mt-2"></div>
                    <div>
                      <div className="font-semibold mb-1">18th-19th Century</div>
                      <p className="text-sm text-muted-foreground">European orchestras commonly tuned around 432Hz for natural harmony</p>
                    </div>
                  </div>
                  <div className="flex items-start gap-4">
                    <div className="w-3 h-3 bg-red-500 rounded-full mt-2"></div>
                    <div>
                      <div className="font-semibold mb-1">1955 - ISO Standard</div>
                      <p className="text-sm text-muted-foreground">440Hz officially adopted as international standard pitch</p>
                    </div>
                  </div>
                  <div className="flex items-start gap-4">
                    <div className="w-3 h-3 bg-green-500 rounded-full mt-2"></div>
                    <div>
                      <div className="font-semibold mb-1">Modern Revival</div>
                      <p className="text-sm text-muted-foreground">Growing movement back to natural frequencies for healing and harmony</p>
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>

            {/* Key Benefits */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              <Card>
                <CardContent className="p-6 text-center">
                  <Heart className="w-12 h-12 text-red-400 mx-auto mb-4" />
                  <h3 className="font-semibold mb-3">Emotional Wellness</h3>
                  <p className="text-sm text-muted-foreground">Natural frequencies promote relaxation, reduce anxiety, and enhance emotional balance</p>
                </CardContent>
              </Card>
              <Card>
                <CardContent className="p-6 text-center">
                  <Sparkles className="w-12 h-12 text-purple-400 mx-auto mb-4" />
                  <h3 className="font-semibold mb-3">Enhanced Creativity</h3>
                  <p className="text-sm text-muted-foreground">Musicians report increased inspiration and flow when working with healing frequencies</p>
                </CardContent>
              </Card>
              <Card>
                <CardContent className="p-6 text-center">
                  <Leaf className="w-12 h-12 text-green-400 mx-auto mb-4" />
                  <h3 className="font-semibold mb-3">Natural Harmony</h3>
                  <p className="text-sm text-muted-foreground">Align with Earth's resonance and cosmic frequencies for deeper connection</p>
                </CardContent>
              </Card>
            </div>
          </TabsContent>

          {/* Natural Frequencies Tab */}
          <TabsContent value="natural" className="space-y-8">
            <Card>
              <CardContent className="p-8">
                <h2 className="text-2xl font-bold mb-6">Natural & Angelic Frequencies</h2>
                <p className="text-card-foreground leading-relaxed mb-6">
                  These frequencies represent a return to natural harmony, aligning with Earth's resonance and cosmic vibrations. 
                  Many musicians and sound healers prefer these tunings for their peaceful, expansive qualities.
                </p>
              </CardContent>
            </Card>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {naturalFreqs.map((frequency) => (
                <FrequencyCard key={frequency.frequency} frequency={frequency} />
              ))}
            </div>

            {/* 432Hz Deep Dive */}
            <Card>
              <CardContent className="p-8">
                <h3 className="text-xl font-bold mb-4 flex items-center gap-3">
                  <div className="w-8 h-8 bg-gradient-to-br from-amber-500 to-orange-500 rounded-full flex items-center justify-center">
                    <span className="text-xs font-bold text-white">432</span>
                  </div>
                  432 Hz - The Mathematics of Harmony
                </h3>
                <div className="space-y-4 text-card-foreground">
                  <p>
                    432 Hz is mathematically consistent with the patterns of the universe. When we multiply 432 by sacred numbers, 
                    we get frequencies that align with natural phenomena:
                  </p>
                  <ul className="space-y-2 ml-6">
                    <li>• 432 × 2 = 864 Hz (related to solar cycles)</li>
                    <li>• 432 × 4 = 1728 Hz (harmonic of Earth's diameter)</li>
                    <li>• 432 ÷ 2 = 216 Hz (lower octave, deeply grounding)</li>
                  </ul>
                  <p>
                    This mathematical relationship suggests that 432 Hz is not arbitrary but reflects fundamental 
                    patterns woven into the fabric of reality itself.
                  </p>
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          {/* Solfeggio Tab */}
          <TabsContent value="solfeggio" className="space-y-8">
            <Card>
              <CardContent className="p-8">
                <h2 className="text-2xl font-bold mb-6">The Sacred Solfeggio Scale</h2>
                <p className="text-card-foreground leading-relaxed mb-6">
                  The Solfeggio frequencies are a set of sacred tones that were used in ancient Gregorian chants. 
                  These frequencies are believed to have profound healing properties and were rediscovered in the 20th century 
                  through the work of Dr. Joseph Puleo and Dr. Leonard Horowitz.
                </p>
                <p className="text-card-foreground leading-relaxed">
                  Each frequency is associated with specific chakras, healing properties, and spiritual benefits. 
                  They form a complete system for sound healing and consciousness transformation.
                </p>
              </CardContent>
            </Card>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {solfeggioFreqs.map((frequency) => (
                <FrequencyCard key={frequency.frequency} frequency={frequency} />
              ))}
            </div>

            {/* Solfeggio Usage Guide */}
            <Card>
              <CardContent className="p-8">
                <h3 className="text-xl font-bold mb-6">How to Use Solfeggio Frequencies</h3>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                  <div>
                    <h4 className="font-semibold mb-4 flex items-center gap-2">
                      <Headphones className="w-5 h-5 text-blue-400" />
                      For Meditation
                    </h4>
                    <ul className="space-y-2 text-sm text-muted-foreground">
                      <li>• Listen with headphones for 10-20 minutes daily</li>
                      <li>• Start with 528 Hz (Love frequency) for beginners</li>
                      <li>• Focus on the intention associated with each frequency</li>
                      <li>• Practice deep breathing while listening</li>
                    </ul>
                  </div>
                  <div>
                    <h4 className="font-semibold mb-4 flex items-center gap-2">
                      <Music className="w-5 h-5 text-purple-400" />
                      For Musicians
                    </h4>
                    <ul className="space-y-2 text-sm text-muted-foreground">
                      <li>• Tune instruments to Solfeggio frequencies</li>
                      <li>• Compose music using these sacred intervals</li>
                      <li>• Layer multiple Solfeggio frequencies for complex healing</li>
                      <li>• Record sessions for personal and client use</li>
                    </ul>
                  </div>
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          {/* Comparison Tab */}
          <TabsContent value="comparison" className="space-y-8">
            {/* 440Hz vs Natural Frequencies */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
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
                    Adopted as the international standard in 1955, 440 Hz is considered by many to create dissonance, 
                    agitation, and imbalance in the human energy field. Critics suggest it pulls people away from natural harmony.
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
                      <span className="text-sm">Artificial standard imposed</span>
                    </div>
                    <div className="flex items-center gap-3">
                      <X className="w-4 h-4 text-red-400" />
                      <span className="text-sm">May increase stress response</span>
                    </div>
                  </div>
                  <AudioPlayer frequency={440} name="Standard Tuning" />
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
                    These frequencies align with Earth's natural resonance and cosmic harmony. Used in ancient traditions 
                    and shown to promote relaxation, creativity, and spiritual connection.
                  </p>
                  <div className="space-y-3 mb-6">
                    <div className="flex items-center gap-3">
                      <CheckCircle className="w-4 h-4 text-green-400" />
                      <span className="text-sm">Promotes peace and balance</span>
                    </div>
                    <div className="flex items-center gap-3">
                      <CheckCircle className="w-4 h-4 text-green-400" />
                      <span className="text-sm">Aligns with natural resonance</span>
                    </div>
                    <div className="flex items-center gap-3">
                      <CheckCircle className="w-4 h-4 text-green-400" />
                      <span className="text-sm">Enhanced creativity and healing</span>
                    </div>
                    <div className="flex items-center gap-3">
                      <CheckCircle className="w-4 h-4 text-green-400" />
                      <span className="text-sm">Supports meditation and mindfulness</span>
                    </div>
                  </div>
                  <AudioPlayer frequency={432} name="Natural Harmony" />
                </CardContent>
              </Card>
            </div>

            {/* Research & Evidence */}
            <Card>
              <CardContent className="p-8">
                <h3 className="text-xl font-bold mb-6">Research & Evidence</h3>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                  <div>
                    <h4 className="font-semibold mb-3 flex items-center gap-2">
                      <Users className="w-5 h-5 text-blue-400" />
                      Scientific Studies
                    </h4>
                    <ul className="space-y-2 text-sm text-muted-foreground">
                      <li>• Studies show 432Hz reduces heart rate and stress</li>
                      <li>• EEG measurements reveal increased alpha brain waves</li>
                      <li>• Participants report greater emotional stability</li>
                      <li>• Improved focus and concentration documented</li>
                    </ul>
                  </div>
                  <div>
                    <h4 className="font-semibold mb-3 flex items-center gap-2">
                      <Clock className="w-5 h-5 text-green-400" />
                      Historical Evidence
                    </h4>
                    <ul className="space-y-2 text-sm text-muted-foreground">
                      <li>• Ancient instruments found tuned to 432Hz</li>
                      <li>• Gregorian chants used Solfeggio frequencies</li>
                      <li>• Traditional healing practices across cultures</li>
                      <li>• Mathematical relationships to natural constants</li>
                    </ul>
                  </div>
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          {/* Natural Frequencies Tab */}
          <TabsContent value="natural" className="space-y-8">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {naturalFreqs.map((frequency) => (
                <FrequencyCard key={frequency.frequency} frequency={frequency} />
              ))}
            </div>
          </TabsContent>

          {/* Solfeggio Tab */}
          <TabsContent value="solfeggio" className="space-y-8">
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {solfeggioFreqs.map((frequency) => (
                <FrequencyCard key={frequency.frequency} frequency={frequency} />
              ))}
            </div>
          </TabsContent>

          {/* Comparison Tab */}
          <TabsContent value="comparison" className="space-y-8">
            <Card>
              <CardContent className="p-8">
                <h3 className="text-xl font-bold mb-6 text-center">Interactive Frequency Comparison</h3>
                <p className="text-muted-foreground text-center mb-8">
                  Listen to the same musical interval played in different tuning systems to experience the difference yourself
                </p>

                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                  <div className="text-center">
                    <div className="bg-red-500/10 border border-red-500/30 rounded-lg p-4 mb-3">
                      <div className="text-lg font-bold text-red-400 mb-2">440 Hz</div>
                      <div className="text-sm text-muted-foreground">Standard</div>
                    </div>
                    <AudioPlayer frequency={440} name="A4 at 440Hz" />
                  </div>

                  <div className="text-center">
                    <div className="bg-amber-500/10 border border-amber-500/30 rounded-lg p-4 mb-3">
                      <div className="text-lg font-bold text-amber-400 mb-2">432 Hz</div>
                      <div className="text-sm text-muted-foreground">Natural</div>
                    </div>
                    <AudioPlayer frequency={432} name="A4 at 432Hz" />
                  </div>

                  <div className="text-center">
                    <div className="bg-slate-500/10 border border-slate-500/30 rounded-lg p-4 mb-3">
                      <div className="text-lg font-bold text-slate-400 mb-2">444 Hz</div>
                      <div className="text-sm text-muted-foreground">Angelic</div>
                    </div>
                    <AudioPlayer frequency={444} name="A4 at 444Hz" />
                  </div>

                  <div className="text-center">
                    <div className="bg-green-500/10 border border-green-500/30 rounded-lg p-4 mb-3">
                      <div className="text-lg font-bold text-green-400 mb-2">528 Hz</div>
                      <div className="text-sm text-muted-foreground">Love</div>
                    </div>
                    <AudioPlayer frequency={528} name="528Hz Love Frequency" />
                  </div>
                </div>
              </CardContent>
            </Card>

            {/* Detailed Comparison Table */}
            <Card>
              <CardContent className="p-8">
                <h3 className="text-xl font-bold mb-6">Frequency Effects Comparison</h3>
                <div className="overflow-x-auto">
                  <table className="w-full text-sm">
                    <thead>
                      <tr className="border-b border-border">
                        <th className="text-left py-3">Frequency</th>
                        <th className="text-left py-3">Physical Effects</th>
                        <th className="text-left py-3">Emotional Effects</th>
                        <th className="text-left py-3">Spiritual Effects</th>
                      </tr>
                    </thead>
                    <tbody className="space-y-2">
                      <tr className="border-b border-border/50">
                        <td className="py-3 font-medium text-red-400">440 Hz</td>
                        <td className="py-3 text-muted-foreground">Tension, agitation</td>
                        <td className="py-3 text-muted-foreground">Anxiety, restlessness</td>
                        <td className="py-3 text-muted-foreground">Disconnection</td>
                      </tr>
                      <tr className="border-b border-border/50">
                        <td className="py-3 font-medium text-amber-400">432 Hz</td>
                        <td className="py-3 text-muted-foreground">Relaxation, harmony</td>
                        <td className="py-3 text-muted-foreground">Peace, creativity</td>
                        <td className="py-3 text-muted-foreground">Earth connection</td>
                      </tr>
                      <tr className="border-b border-border/50">
                        <td className="py-3 font-medium text-slate-400">444 Hz</td>
                        <td className="py-3 text-muted-foreground">Clarity, alertness</td>
                        <td className="py-3 text-muted-foreground">Courage, confidence</td>
                        <td className="py-3 text-muted-foreground">Higher realms</td>
                      </tr>
                      <tr>
                        <td className="py-3 font-medium text-green-400">528 Hz</td>
                        <td className="py-3 text-muted-foreground">DNA repair, healing</td>
                        <td className="py-3 text-muted-foreground">Love, compassion</td>
                        <td className="py-3 text-muted-foreground">Heart opening</td>
                      </tr>
                    </tbody>
                  </table>
                </div>
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>

        {/* Call to Action */}
        <div className="text-center mt-16">
          <Card className="bg-gradient-to-r from-primary/10 to-accent/10 border border-primary/30">
            <CardContent className="p-8">
              <h3 className="text-2xl font-bold mb-4">Ready to Experience the Transformation?</h3>
              <p className="text-muted-foreground mb-6">
                Put your knowledge into practice with our tuning and retuning tools
              </p>
              <div className="flex gap-4 justify-center">
                <Button 
                  className="bg-primary hover:bg-primary/90"
                  onClick={() => setLocation('/tuner')}
                  data-testid="button-try-tuner"
                >
                  Try the Tuner
                </Button>
                <Button 
                  variant="outline"
                  onClick={() => setLocation('/retuner')}
                  data-testid="button-try-retuner"
                >
                  Retune a Song
                </Button>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
