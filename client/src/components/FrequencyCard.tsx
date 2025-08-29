import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Play, Square } from "lucide-react";
import { FrequencyPlayer } from "@/lib/audioUtils";
import { useToast } from "@/hooks/use-toast";
import type { FrequencyInfo } from "@/lib/frequencyData";

interface FrequencyCardProps {
  frequency: FrequencyInfo;
}

const colorMap = {
  red: "from-red-500 to-red-600",
  orange: "from-orange-500 to-yellow-500", 
  yellow: "from-yellow-500 to-yellow-600",
  green: "from-green-500 to-emerald-500",
  blue: "from-blue-500 to-cyan-500",
  indigo: "from-indigo-500 to-purple-500",
  purple: "from-purple-500 to-pink-500",
  violet: "from-violet-500 to-purple-600",
  amber: "from-amber-500 to-orange-500",
  slate: "from-slate-500 to-gray-500",
};

export function FrequencyCard({ frequency }: FrequencyCardProps) {
  const [isPlaying, setIsPlaying] = useState(false);
  const [frequencyPlayer] = useState(() => new FrequencyPlayer());
  const { toast } = useToast();

  const handlePlayFrequency = async () => {
    try {
      if (isPlaying) {
        frequencyPlayer.stop();
        setIsPlaying(false);
        return;
      }

      await frequencyPlayer.playFrequency(frequency.frequency, 3000);
      setIsPlaying(true);

      setTimeout(() => {
        setIsPlaying(false);
      }, 3000);
    } catch (error) {
      toast({
        title: "Audio Error",
        description: "Unable to play frequency. Please check your browser permissions.",
        variant: "destructive",
      });
    }
  };

  const gradientClass = colorMap[frequency.color as keyof typeof colorMap] || "from-gray-500 to-gray-600";

  return (
    <Card className="hover:border-purple-500/50 transition-colors">
      <CardContent className="p-6">
        <div className="flex items-center gap-3 mb-4">
          <div className={`w-10 h-10 bg-gradient-to-br ${gradientClass} rounded-full flex items-center justify-center`}>
            <span className="text-sm font-bold text-white">{frequency.frequency}</span>
          </div>
          <div>
            <div className="font-semibold">{frequency.name}</div>
            <div className="text-sm text-muted-foreground">{frequency.frequency} Hz</div>
          </div>
        </div>
        
        <p className="text-sm text-card-foreground mb-4 leading-relaxed">
          {frequency.description}
        </p>
        
        {frequency.benefits.length > 0 && (
          <div className="mb-4">
            <h4 className="text-sm font-medium mb-2">Benefits:</h4>
            <ul className="text-xs text-muted-foreground space-y-1">
              {frequency.benefits.slice(0, 3).map((benefit, index) => (
                <li key={index} className="flex items-start gap-2">
                  <span className="text-primary">•</span>
                  {benefit}
                </li>
              ))}
            </ul>
          </div>
        )}

        <Button
          className="w-full bg-purple-500/20 hover:bg-purple-500/30 border border-purple-500/50 text-purple-300 transition-colors"
          variant="outline"
          onClick={handlePlayFrequency}
          data-testid={`button-frequency-card-${frequency.frequency}`}
        >
          {isPlaying ? (
            <>
              <Square className="w-4 h-4 mr-2" />
              Stop
            </>
          ) : (
            <>
              <Play className="w-4 h-4 mr-2" />
              Listen & Learn
            </>
          )}
        </Button>
      </CardContent>
    </Card>
  );
}
