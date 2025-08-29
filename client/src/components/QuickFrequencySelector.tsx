import { useState } from "react";
import { FrequencyPlayer } from "@/lib/audioUtils";
import { Button } from "@/components/ui/button";
import { Play, Square } from "lucide-react";
import { useToast } from "@/hooks/use-toast";

interface FrequencyOption {
  frequency: number;
  name: string;
  description: string;
  colorClass: string;
  borderClass: string;
}

const frequencyOptions: FrequencyOption[] = [
  {
    frequency: 440,
    name: "440 Hz",
    description: "Standard tuning (artificial)",
    colorClass: "bg-red-500/20 text-red-300",
    borderClass: "border-red-500/50",
  },
  {
    frequency: 432,
    name: "432 Hz", 
    description: "Natural harmony",
    colorClass: "bg-amber-500/20 text-amber-300",
    borderClass: "border-amber-500/50",
  },
  {
    frequency: 444,
    name: "444 Hz",
    description: "Angelic resonance", 
    colorClass: "bg-slate-500/20 text-slate-300",
    borderClass: "border-slate-500/50",
  },
  {
    frequency: 528,
    name: "528 Hz",
    description: "Love frequency",
    colorClass: "bg-green-500/20 text-green-300",
    borderClass: "border-green-500/50",
  },
];

export function QuickFrequencySelector() {
  const [currentlyPlaying, setCurrentlyPlaying] = useState<number | null>(null);
  const [frequencyPlayer] = useState(() => new FrequencyPlayer());
  const { toast } = useToast();

  const handlePlayFrequency = async (frequency: number) => {
    try {
      if (currentlyPlaying === frequency) {
        frequencyPlayer.stop();
        setCurrentlyPlaying(null);
        return;
      }

      if (currentlyPlaying) {
        frequencyPlayer.stop();
      }

      await frequencyPlayer.playFrequency(frequency, 3000);
      setCurrentlyPlaying(frequency);

      setTimeout(() => {
        setCurrentlyPlaying(null);
      }, 3000);
    } catch (error) {
      toast({
        title: "Audio Error",
        description: "Unable to play frequency. Please check your browser permissions.",
        variant: "destructive",
      });
    }
  };

  return (
    <section className="py-16 bg-card/50">
      <div className="container mx-auto px-4">
        <div className="text-center mb-12">
          <h2 className="text-3xl font-bold mb-4">Experience the Difference</h2>
          <p className="text-muted-foreground text-lg">Listen to the same tone at different frequencies and feel the transformation</p>
        </div>
        
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 max-w-6xl mx-auto">
          {frequencyOptions.map((option) => (
            <div
              key={option.frequency}
              className="frequency-selector bg-card border rounded-xl p-6 text-center"
            >
              <div className={`h-4 w-full rounded-full mb-4 ${
                option.frequency === 440 ? 'frequency-harmful' :
                option.frequency === 432 ? 'frequency-432' :
                option.frequency === 444 ? 'frequency-444' :
                'bg-gradient-to-r from-green-500 to-emerald-500'
              }`}></div>
              <h3 className="text-xl font-semibold mb-2">{option.name}</h3>
              <p className="text-sm text-muted-foreground mb-4">{option.description}</p>
              <Button
                className={`w-full border hover:opacity-80 transition-all ${option.colorClass} ${option.borderClass}`}
                variant="outline"
                onClick={() => handlePlayFrequency(option.frequency)}
                data-testid={`button-frequency-${option.frequency}`}
              >
                {currentlyPlaying === option.frequency ? (
                  <>
                    <Square className="w-4 h-4 mr-2" />
                    Stop
                  </>
                ) : (
                  <>
                    <Play className="w-4 h-4 mr-2" />
                    Play
                  </>
                )}
              </Button>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
