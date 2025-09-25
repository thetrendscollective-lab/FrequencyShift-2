import { useState } from "react";
import { NavigationHeader } from "@/components/NavigationHeader";
import { AuthModals } from "@/components/AuthModals";
import { ObjectUploader } from "@/components/ObjectUploader";
import { AudioPlayer } from "@/components/AudioPlayer";
import { useAuth } from "@/hooks/useAuth";
import { useQuery, useMutation } from "@tanstack/react-query";
import { queryClient, apiRequest } from "@/lib/queryClient";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useToast } from "@/hooks/use-toast";
import { isUnauthorizedError } from "@/lib/authUtils";
import { frequencies } from "@/lib/frequencyData";
import { Link } from "wouter";
import { 
  Upload, 
  Download, 
  Loader, 
  Music, 
  Zap, 
  Crown, 
  AlertCircle,
  CheckCircle,
  Settings,
  UserPlus,
  Lock,
  Headphones,
  Phone,
  MessageCircle,
  FileText,
  Mic
} from "lucide-react";
import type { UploadResult } from "@uppy/core";
import { useEffect } from "react";

export default function Retuner() {
  const { isAuthenticated, isLoading, user } = useAuth();
  const { toast } = useToast();
  
  const [selectedFrequency, setSelectedFrequency] = useState(432);
  const [uploadedFile, setUploadedFile] = useState<string | null>(null);
  const [processingAudioId, setProcessingAudioId] = useState<string | null>(null);
  const [completedAudioFileId, setCompletedAudioFileId] = useState<string | null>(null);
  const [showLoginModal, setShowLoginModal] = useState(false);
  const [showSignupModal, setShowSignupModal] = useState(false);

  // Welcome message for anonymous users
  useEffect(() => {
    if (!isLoading && !isAuthenticated) {
      toast({
        title: "Welcome to Song Retuner!",
        description: "Sign up to transform your music library with healing frequencies.",
      });
    }
  }, [isAuthenticated, isLoading, toast]);

  // Check if user has Pro access
  const isProUser = user?.subscriptionTier === 'pro' || user?.subscriptionTier === 'studio';

  const { data: usage } = useQuery({
    queryKey: ["/api/usage"],
    enabled: isAuthenticated,
  });

  // Poll for processing status if we have a processing audio ID
  const { data: processingStatus } = useQuery({
    queryKey: ["/api/audio/status", processingAudioId],
    enabled: !!processingAudioId,
    refetchInterval: 2000,
  });

  // Stop polling when processing is complete
  useEffect(() => {
    if ((processingStatus as any)?.status === "completed" || (processingStatus as any)?.status === "failed") {
      const currentProcessingId = processingAudioId;
      setProcessingAudioId(null);
      if ((processingStatus as any)?.status === "completed") {
        setCompletedAudioFileId(currentProcessingId);
        toast({
          title: "Pitch Shifting Complete",
          description: "Your audio has been converted from A=440Hz to A=432Hz tuning!"
        });
      } else {
        toast({
          title: "Processing Failed",
          description: "There was an error processing your audio file.",
          variant: "destructive",
        });
      }
      queryClient.invalidateQueries({ queryKey: ["/api/usage"] });
    }
  }, [processingStatus, toast, processingAudioId]);

  const uploadMutation = useMutation({
    mutationFn: async ({ filename, objectPath }: { filename: string; objectPath: string }) => {
      const response = await apiRequest("POST", "/api/audio/upload", {
        filename,
        objectPath,
        targetFrequency: selectedFrequency,
      });
      return response.json();
    },
    onSuccess: (data) => {
      toast({
        title: "Upload Successful",
        description: "Your audio file has been uploaded. Starting processing...",
      });
      setProcessingAudioId(data.audioFileId);
      handleProcessAudio(data.audioFileId);
      queryClient.invalidateQueries({ queryKey: ["/api/usage"] });
    },
    onError: (error) => {
      if (isUnauthorizedError(error)) {
        toast({
          title: "Please Sign In",
          description: "You need to sign in to upload and process audio files.",
          variant: "destructive",
        });
        setShowLoginModal(true);
        return;
      }
      
      let errorMessage = "Failed to upload audio file";
      if (error.message.includes("429")) {
        errorMessage = "Upload limit reached for your subscription tier";
      }
      
      toast({
        title: "Upload Failed",
        description: errorMessage,
        variant: "destructive",
      });
    },
  });

  const processMutation = useMutation({
    mutationFn: async (audioFileId: string) => {
      const response = await apiRequest("POST", "/api/audio/process", {
        audioFileId,
      });
      return response.json();
    },
  });

  const handleGetUploadParameters = async () => {
    const response = await apiRequest("POST", "/api/objects/upload");
    const data = await response.json();
    return {
      method: "PUT" as const,
      url: data.uploadURL,
    };
  };

  const handleUploadComplete = (result: UploadResult<Record<string, unknown>, Record<string, unknown>>) => {
    if (result.successful && result.successful.length > 0) {
      const file = result.successful[0];
      uploadMutation.mutate({
        filename: file.name || 'untitled',
        objectPath: file.uploadURL || '',
      });
      setUploadedFile(file.name || 'untitled');
    }
  };

  const handleProcessAudio = (audioFileId: string) => {
    processMutation.mutate(audioFileId);
  };

  const handleDownload = async () => {
    if (!completedAudioFileId) {
      toast({
        title: "Download Error",
        description: "No processed file available for download.",
        variant: "destructive",
      });
      return;
    }

    try {
      const response = await fetch(`/api/audio/download/${completedAudioFileId}`, {
        method: 'GET',
        credentials: 'include',
      });

      if (!response.ok) {
        throw new Error(`Download failed: ${response.status} ${response.statusText}`);
      }

      // Get the filename from content-disposition header if available
      const contentDisposition = response.headers.get('content-disposition');
      let filename = `retuned_${selectedFrequency}Hz.wav`;
      if (contentDisposition) {
        const filenameMatch = contentDisposition.match(/filename="([^"]+)"/);
        if (filenameMatch) {
          filename = filenameMatch[1];
        }
      }

      // Create download
      const blob = await response.blob();
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = filename;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(url);

      toast({
        title: "Download Started",
        description: "Your retuned song is downloading now.",
      });
    } catch (error) {
      console.error('Download error:', error);
      toast({
        title: "Download Failed",
        description: error instanceof Error ? error.message : "Failed to download the processed audio file.",
        variant: "destructive",
      });
    }
  };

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

  const getAvailableTargetFrequencies = () => {
    const tier = user?.subscriptionTier || 'free';
    
    switch (tier) {
      case 'free':
        return [];
      case 'basic':
        return frequencies.filter(f => [432, 444].includes(f.frequency));
      case 'pro':
      case 'studio':
        return frequencies.filter(f => f.frequency !== 440);
      default:
        return [];
    }
  };

  const availableTargetFrequencies = getAvailableTargetFrequencies();
  const usageData = usage as any;
  const isUnlimited = usageData ? usageData.retunesLimit >= 999999 : false;
  const usagePercentage = usageData && !isUnlimited ? Math.min((usageData.retunesUsed / Math.max(usageData.retunesLimit, 1)) * 100, 100) : 0;
  const canUpload = usageData ? usageData.retunesUsed < usageData.retunesLimit : false;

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
            <h1 className="text-4xl font-bold mb-4">Song Retuner</h1>
            <p className="text-muted-foreground text-lg">Transform any song from A=440Hz tuning to A=432Hz healing frequency</p>
          </div>

          {/* Usage Display */}
          {usageData && (
            <Card className="mb-8">
              <CardContent className="p-6">
                <div className="flex items-center justify-between mb-4">
                  <div className="flex items-center gap-3">
                    <Badge className={`${tierInfo.bgColor} ${tierInfo.color} border-0`} data-testid="badge-retuner-tier">
                      <TierIcon className="w-4 h-4 mr-1" />
                      {tierInfo.name} Plan
                    </Badge>
                    <span className="text-sm text-muted-foreground">
                      {usageData.retunesUsed} / {isUnlimited ? '∞' : usageData.retunesLimit} retunes used this month
                    </span>
                  </div>
                  <Link href="/pricing">
                    <Button variant="outline" size="sm" data-testid="button-manage-plan">
                      <Settings className="w-4 h-4 mr-2" />
                      Manage Plan
                    </Button>
                  </Link>
                </div>
                {!isUnlimited && (
                  <Progress value={usagePercentage} className="h-3" />
                )}
              </CardContent>
            </Card>
          )}

          {/* Freemium Notice for Anonymous/Free Users */}
          {(!isAuthenticated || !user?.subscriptionTier || user.subscriptionTier === 'free') ? (
            <Card className="border-purple-500/50 bg-purple-500/5">
              <CardContent className="p-6">
                <div className="flex items-start gap-4">
                  <div className="w-12 h-12 bg-purple-500/20 rounded-full flex items-center justify-center flex-shrink-0">
                    <Lock className="w-6 h-6 text-purple-400" />
                  </div>
                  <div className="flex-1">
                    <h3 className="text-xl font-semibold mb-3">
                      {!isAuthenticated ? "Song Retuning Requires an Account" : "Upgrade to Access Song Retuning"}
                    </h3>
                    <p className="text-muted-foreground mb-4">
                      {!isAuthenticated 
                        ? "Transform your music library with healing frequencies! Sign up to retune up to 5 songs per month with our Basic plan, or try our free tuner to experience the difference."
                        : "You're on the free tier. Transform your music library with healing frequencies. Start with our Basic plan to retune up to 5 songs per month."
                      }
                    </p>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-3 mb-6">
                      <div className="bg-background rounded-lg p-4">
                        <h4 className="font-semibold mb-2 text-green-400">✓ Free Tier Includes</h4>
                        <ul className="text-sm text-muted-foreground space-y-1">
                          <li>• Instrument tuner (432Hz, 444Hz)</li>
                          <li>• Educational content</li>
                          <li>• Frequency benefits guide</li>
                        </ul>
                      </div>
                      <div className="bg-background rounded-lg p-4">
                        <h4 className="font-semibold mb-2 text-purple-400">⭐ Premium Features</h4>
                        <ul className="text-sm text-muted-foreground space-y-1">
                          <li>• Song retuning (5-50/month)</li>
                          <li>• All Solfeggio frequencies</li>
                          <li>• Advanced tuner features</li>
                        </ul>
                      </div>
                    </div>
                    <div className="flex flex-wrap gap-3">
                      {!isAuthenticated ? (
                        <>
                          <Button 
                            onClick={() => setShowSignupModal(true)}
                            className="bg-primary hover:bg-primary/90"
                            data-testid="button-signup-retuner"
                          >
                            <UserPlus className="w-4 h-4 mr-2" />
                            Sign Up & Get Started
                          </Button>
                          <Link href="/tuner">
                            <Button variant="outline" data-testid="button-try-free-tuner">
                              <Music className="w-4 h-4 mr-2" />
                              Try Free Tuner
                            </Button>
                          </Link>
                        </>
                      ) : (
                        <Link href="/pricing">
                          <Button className="bg-primary hover:bg-primary/90" data-testid="button-upgrade-retuner">
                            <Crown className="w-4 h-4 mr-2" />
                            View Plans & Upgrade
                          </Button>
                        </Link>
                      )}
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>
          ) : !canUpload ? (
            <Card className="border-red-500/50">
              <CardContent className="p-6 text-center">
                <AlertCircle className="w-12 h-12 text-red-400 mx-auto mb-4" />
                <h3 className="text-xl font-semibold mb-4">Monthly Limit Reached</h3>
                <p className="text-muted-foreground mb-6">
                  You've used all {usageData?.retunesLimit} retunes for this month. Upgrade to a higher tier for more conversions.
                </p>
                <Link href="/pricing">
                  <Button className="bg-primary hover:bg-primary/90" data-testid="button-upgrade-limit">
                    Upgrade Plan
                  </Button>
                </Link>
              </CardContent>
            </Card>
          ) : (
            <Card className="bg-card border border-border">
              <CardContent className="p-8">
                {/* Target Frequency Selection */}
                <div className="mb-8">
                  <label className="block text-sm font-medium mb-4">Select Target Frequency</label>
                  <Select value={selectedFrequency.toString()} onValueChange={(value) => setSelectedFrequency(parseInt(value))}>
                    <SelectTrigger className="w-full" data-testid="select-target-frequency">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {availableTargetFrequencies.map((freq) => (
                        <SelectItem key={freq.frequency} value={freq.frequency.toString()}>
                          {freq.frequency} Hz - {freq.name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                {/* Pro Features */}
                {isProUser && (
                  <>
                    <div className="mb-8 p-6 bg-gradient-to-r from-purple-500/10 to-blue-500/10 rounded-xl border border-purple-200 dark:border-purple-800">
                      <div className="flex items-center gap-2 mb-4">
                        <Crown className="w-5 h-5 text-purple-600" />
                        <h3 className="text-lg font-semibold text-purple-700 dark:text-purple-300">Pro Features Active</h3>
                      </div>
                      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                        <div className="flex items-center gap-2 text-sm">
                          <Music className="w-4 h-4 text-purple-600" />
                          <span>All Solfeggio Frequencies Available</span>
                        </div>
                        <div className="flex items-center gap-2 text-sm">
                          <FileText className="w-4 h-4 text-purple-600" />
                          <span>100MB File Limit (vs 50MB)</span>
                        </div>
                        <div className="flex items-center gap-2 text-sm">
                          <Headphones className="w-4 h-4 text-purple-600" />
                          <span>Studio Quality Processing</span>
                        </div>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-8">
                      {/* Advanced Recording Tools */}
                      <Card>
                        <CardContent className="p-6">
                          <div className="flex items-center gap-2 mb-4">
                            <Headphones className="w-5 h-5 text-purple-600" />
                            <h4 className="font-semibold">Advanced Recording Tools</h4>
                            <Badge variant="secondary" className="bg-purple-100 text-purple-700">Pro</Badge>
                          </div>
                          <div className="space-y-3">
                            <div className="p-3 border rounded-lg bg-gray-50 dark:bg-gray-800">
                              <div className="flex items-center gap-2 mb-1">
                                <Mic className="w-4 h-4" />
                                <span className="font-medium text-sm">Studio Quality</span>
                              </div>
                              <p className="text-xs text-muted-foreground">48kHz high-resolution processing</p>
                            </div>
                            <div className="p-3 border rounded-lg bg-gray-50 dark:bg-gray-800">
                              <div className="flex items-center gap-2 mb-1">
                                <Settings className="w-4 h-4" />
                                <span className="font-medium text-sm">Custom Presets</span>
                              </div>
                              <p className="text-xs text-muted-foreground">Save favorite frequency combinations</p>
                            </div>
                          </div>
                        </CardContent>
                      </Card>

                      {/* Priority Support */}
                      <Card>
                        <CardContent className="p-6">
                          <div className="flex items-center gap-2 mb-4">
                            <Phone className="w-5 h-5 text-green-600" />
                            <h4 className="font-semibold">Priority Support</h4>
                            <Badge variant="secondary" className="bg-green-100 text-green-700">Pro</Badge>
                          </div>
                          <div className="space-y-3">
                            <div className="p-3 border rounded-lg bg-green-50 dark:bg-green-900/20">
                              <div className="flex items-center gap-2 mb-1">
                                <Phone className="w-4 h-4 text-green-600" />
                                <span className="font-medium text-sm">Phone Support</span>
                              </div>
                              <p className="text-xs font-mono bg-white dark:bg-gray-800 p-1 rounded border">+1 (555) 432-FREQ</p>
                            </div>
                            <div className="p-3 border rounded-lg bg-green-50 dark:bg-green-900/20">
                              <Button variant="outline" size="sm" className="w-full" data-testid="button-live-chat">
                                <MessageCircle className="w-4 h-4 mr-2" />
                                Start Live Chat
                              </Button>
                            </div>
                          </div>
                        </CardContent>
                      </Card>
                    </div>
                  </>
                )}

                {/* Upload Area */}
                <div className="mb-8">
                  {!uploadedFile ? (
                    <ObjectUploader
                      maxNumberOfFiles={1}
                      maxFileSize={isProUser ? 104857600 : 52428800} // 100MB for Pro, 50MB for others
                      acceptedFileTypes={isProUser ? ['.mp3', '.wav', '.m4a', '.aac', '.flac', '.ogg'] : ['.mp3', '.wav', '.m4a', '.aac']}
                      onGetUploadParameters={handleGetUploadParameters}
                      onComplete={handleUploadComplete}
                      buttonClassName="w-full h-32 border-2 border-dashed border-border rounded-xl hover:border-primary/50 transition-colors group"
                    >
                      <div className="flex flex-col items-center">
                        <div className="w-16 h-16 bg-primary/20 rounded-full flex items-center justify-center mb-4 group-hover:bg-primary/30 transition-colors">
                          <Upload className="w-8 h-8 text-primary" />
                        </div>
                        <h3 className="text-xl font-semibold mb-2">Upload Your Song</h3>
                        <p className="text-muted-foreground mb-2">
                          Click to select your {isProUser ? 'MP3, WAV, M4A, AAC, FLAC, or OGG' : 'MP3, WAV, M4A, or AAC'} file
                        </p>
                        <p className="text-sm text-muted-foreground">
                          Maximum file size: {isProUser ? '100MB' : '50MB'}
                          {isProUser && <span className="text-purple-600 font-medium"> (Pro)</span>}
                        </p>
                      </div>
                    </ObjectUploader>
                  ) : (
                    <div className="bg-background rounded-xl p-6 text-center">
                      <CheckCircle className="w-12 h-12 text-green-400 mx-auto mb-4" />
                      <h3 className="text-lg font-semibold mb-2">File Uploaded</h3>
                      <p className="text-muted-foreground mb-4" data-testid="text-uploaded-filename">{uploadedFile}</p>
                      <p className="text-sm text-muted-foreground">
                        Converting to {frequencies.find(f => f.frequency === selectedFrequency)?.name} ({selectedFrequency} Hz)
                      </p>
                    </div>
                  )}
                </div>

                {/* Processing Status */}
                {processingAudioId && (
                  <div className="bg-background rounded-xl p-6 mb-6">
                    <div className="flex items-center gap-4">
                      <div className="w-12 h-12 bg-primary/20 rounded-full flex items-center justify-center">
                        <Loader className="w-6 h-6 text-primary animate-spin" />
                      </div>
                      <div className="flex-1">
                        <div className="text-lg font-semibold mb-2" data-testid="text-processing-status">Processing Your Song...</div>
                        <div className="w-full bg-secondary rounded-full h-2">
                          <div className="bg-primary h-2 rounded-full transition-all duration-300 animate-pulse" style={{width: "65%"}}></div>
                        </div>
                        <div className="text-sm text-muted-foreground mt-2">
                          Converting to {selectedFrequency} Hz • This may take a few minutes
                        </div>
                      </div>
                    </div>
                  </div>
                )}

                {/* Before/After Comparison */}
                {uploadedFile && !processingAudioId && (
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-8">
                    <div>
                      <h4 className="text-sm font-medium mb-3 flex items-center gap-2">
                        <span className="w-3 h-3 bg-red-500 rounded-full"></span>
                        Original (A=440Hz tuning)
                      </h4>
                      <AudioPlayer 
                        frequency={440}
                        name="Original Version"
                      />
                    </div>
                    <div>
                      <h4 className="text-sm font-medium mb-3 flex items-center gap-2">
                        <span className="w-3 h-3 bg-green-500 rounded-full"></span>
                        Retuned ({selectedFrequency} Hz)
                      </h4>
                      <AudioPlayer 
                        frequency={selectedFrequency}
                        name="Retuned Version"
                      />
                    </div>
                  </div>
                )}

                {/* Download Section */}
                {uploadedFile && !processingAudioId && (
                  <div className="text-center">
                    <Button 
                      onClick={handleDownload}
                      disabled={!completedAudioFileId}
                      className="bg-primary hover:bg-primary/90 text-primary-foreground px-8 py-4 text-lg font-semibold disabled:opacity-50 disabled:cursor-not-allowed"
                      data-testid="button-download-retuned"
                    >
                      <Download className="w-5 h-5 mr-2" />
                      {completedAudioFileId ? 'Download Retuned Song' : 'Processing...'}
                    </Button>
                    <p className="text-sm text-muted-foreground mt-4">
                      {completedAudioFileId 
                        ? "Your retuned song is ready for download in high quality."
                        : "Your song is being processed. The download button will be enabled when complete."
                      }
                    </p>
                  </div>
                )}

                {/* Instructions */}
                {!uploadedFile && (
                  <div className="bg-muted/50 rounded-lg p-6">
                    <h4 className="font-semibold mb-3">How it Works:</h4>
                    <ol className="space-y-2 text-sm text-muted-foreground">
                      <li>1. Select your desired target frequency from the dropdown above</li>
                      <li>2. Upload your audio file (MP3, WAV, M4A, or AAC format)</li>
                      <li>3. Our algorithms will pitch-shift your entire song from A=440Hz to A=432Hz tuning</li>
                      <li>4. Download the transformed version with enhanced harmony</li>
                      <li>5. Compare the before and after to feel the difference</li>
                    </ol>
                  </div>
                )}
              </CardContent>
            </Card>
          )}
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
