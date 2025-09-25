import { useState } from "react";
import { useAuth } from "@/hooks/useAuth";
import { useQuery } from "@tanstack/react-query";
import { NavigationHeader } from "@/components/NavigationHeader";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Progress } from "@/components/ui/progress";
import { Separator } from "@/components/ui/separator";
import { useToast } from "@/hooks/use-toast";
import { useLocation } from "wouter";
import { 
  Crown, 
  Upload, 
  Download, 
  Settings, 
  Share, 
  Phone, 
  MessageCircle,
  Layers,
  Palette,
  Link as LinkIcon,
  FolderOpen,
  Wand2,
  Users,
  Lock,
  Zap
} from "lucide-react";

export default function Studio() {
  const { user, isAuthenticated } = useAuth();
  const [, setLocation] = useLocation();
  const { toast } = useToast();
  const [activeTab, setActiveTab] = useState("batch");

  // Redirect if not authenticated or not Studio tier
  if (!isAuthenticated) {
    setLocation("/login");
    return null;
  }

  if (user?.subscriptionTier !== 'studio') {
    setLocation("/pricing");
    return null;
  }

  const { data: usage } = useQuery<{
    retunesUsed: number;
    retunesLimit: number;
    subscriptionTier: string;
  }>({
    queryKey: ["/api/usage"],
  });

  const handleContactSupport = (type: 'phone' | 'chat') => {
    if (type === 'phone') {
      toast({
        title: "Studio Support",
        description: "Please call us at +1 (555) 432-FREQ for immediate Studio-level assistance.",
      });
    } else {
      toast({
        title: "Chat Support",
        description: "Opening Studio chat support... (Feature coming soon)",
      });
    }
  };

  return (
    <div className="min-h-screen bg-background text-foreground">
      <NavigationHeader />

      <div className="container mx-auto px-4 py-8 max-w-6xl">
        {/* Studio Header */}
        <div className="flex items-center justify-between mb-8">
          <div className="flex items-center gap-4">
            <div className="w-12 h-12 bg-amber-500/20 rounded-xl flex items-center justify-center">
              <Crown className="w-6 h-6 text-amber-400" />
            </div>
            <div>
              <h1 className="text-3xl font-bold">Studio Hub</h1>
              <p className="text-muted-foreground">Professional audio retuning tools and workspace</p>
            </div>
          </div>
          <Badge className="bg-amber-500/20 text-amber-400 border-0 px-4 py-2" data-testid="badge-studio-plan">
            <Crown className="w-4 h-4 mr-2" />
            Studio Plan
          </Badge>
        </div>

        {/* Quick Stats */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
          <Card>
            <CardContent className="p-6">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 bg-green-500/20 rounded-lg flex items-center justify-center">
                  <Zap className="w-5 h-5 text-green-400" />
                </div>
                <div>
                  <p className="text-sm text-muted-foreground">Monthly Usage</p>
                  <p className="text-2xl font-bold" data-testid="text-studio-usage">
                    {usage?.retunesUsed || 0} / ∞
                  </p>
                </div>
              </div>
            </CardContent>
          </Card>
          
          <Card>
            <CardContent className="p-6">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 bg-blue-500/20 rounded-lg flex items-center justify-center">
                  <Upload className="w-5 h-5 text-blue-400" />
                </div>
                <div>
                  <p className="text-sm text-muted-foreground">Batch Queue</p>
                  <p className="text-2xl font-bold">0 files</p>
                </div>
              </div>
            </CardContent>
          </Card>
          
          <Card>
            <CardContent className="p-6">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 bg-purple-500/20 rounded-lg flex items-center justify-center">
                  <Share className="w-5 h-5 text-purple-400" />
                </div>
                <div>
                  <p className="text-sm text-muted-foreground">Shared Files</p>
                  <p className="text-2xl font-bold">0 shared</p>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Studio Tools Tabs */}
        <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-6">
          <TabsList className="grid w-full grid-cols-5">
            <TabsTrigger value="batch" data-testid="tab-batch-processing">
              <Layers className="w-4 h-4 mr-2" />
              Batch Processing
            </TabsTrigger>
            <TabsTrigger value="tools" data-testid="tab-studio-tools">
              <Wand2 className="w-4 h-4 mr-2" />
              Studio Tools
            </TabsTrigger>
            <TabsTrigger value="sharing" data-testid="tab-sharing">
              <Share className="w-4 h-4 mr-2" />
              Sharing
            </TabsTrigger>
            <TabsTrigger value="branding" data-testid="tab-white-label">
              <Palette className="w-4 h-4 mr-2" />
              White Label
            </TabsTrigger>
            <TabsTrigger value="support" data-testid="tab-support">
              <Phone className="w-4 h-4 mr-2" />
              Support
            </TabsTrigger>
          </TabsList>

          {/* Batch Processing */}
          <TabsContent value="batch" className="space-y-6">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Layers className="w-5 h-5" />
                  Batch Processing Workspace
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-6">
                <div className="border-2 border-dashed border-border rounded-xl p-12 text-center">
                  <div className="w-16 h-16 bg-primary/20 rounded-full flex items-center justify-center mx-auto mb-4">
                    <Upload className="w-8 h-8 text-primary" />
                  </div>
                  <h3 className="text-xl font-semibold mb-2">Upload Multiple Files</h3>
                  <p className="text-muted-foreground mb-4">
                    Drag and drop up to 50 audio files for batch processing
                  </p>
                  <Button className="bg-primary hover:bg-primary/90" data-testid="button-batch-upload">
                    <Upload className="w-4 h-4 mr-2" />
                    Select Files for Batch
                  </Button>
                </div>

                <div className="bg-muted/50 rounded-lg p-6">
                  <h4 className="font-semibold mb-3">Batch Features:</h4>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div className="flex items-center gap-3">
                      <div className="w-2 h-2 bg-green-500 rounded-full"></div>
                      <span className="text-sm">Process up to 50 files simultaneously</span>
                    </div>
                    <div className="flex items-center gap-3">
                      <div className="w-2 h-2 bg-green-500 rounded-full"></div>
                      <span className="text-sm">Apply same frequency to all files</span>
                    </div>
                    <div className="flex items-center gap-3">
                      <div className="w-2 h-2 bg-green-500 rounded-full"></div>
                      <span className="text-sm">Background processing with email notifications</span>
                    </div>
                    <div className="flex items-center gap-3">
                      <div className="w-2 h-2 bg-green-500 rounded-full"></div>
                      <span className="text-sm">Bulk download as ZIP file</span>
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          {/* Studio Tools & Presets */}
          <TabsContent value="tools" className="space-y-6">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Wand2 className="w-5 h-5" />
                  Advanced Studio Tools
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-6">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div className="space-y-4">
                    <h4 className="font-semibold">Custom Frequency Presets</h4>
                    <div className="space-y-3">
                      <div className="flex items-center justify-between p-3 bg-background rounded-lg">
                        <span>Studio Master (432 Hz)</span>
                        <Button variant="outline" size="sm" data-testid="button-preset-studio">Apply</Button>
                      </div>
                      <div className="flex items-center justify-between p-3 bg-background rounded-lg">
                        <span>Healing Collection (528 Hz)</span>
                        <Button variant="outline" size="sm" data-testid="button-preset-healing">Apply</Button>
                      </div>
                      <div className="flex items-center justify-between p-3 bg-background rounded-lg">
                        <span>Custom Range (20-20,000 Hz)</span>
                        <Button variant="outline" size="sm" data-testid="button-preset-custom">Configure</Button>
                      </div>
                    </div>
                  </div>

                  <div className="space-y-4">
                    <h4 className="font-semibold">Processing Options</h4>
                    <div className="space-y-3">
                      <div className="flex items-center justify-between p-3 bg-background rounded-lg">
                        <span>High-Quality Mode</span>
                        <Button variant="outline" size="sm">Enabled</Button>
                      </div>
                      <div className="flex items-center justify-between p-3 bg-background rounded-lg">
                        <span>Stereo Preservation</span>
                        <Button variant="outline" size="sm">Enabled</Button>
                      </div>
                      <div className="flex items-center justify-between p-3 bg-background rounded-lg">
                        <span>Metadata Retention</span>
                        <Button variant="outline" size="sm">Enabled</Button>
                      </div>
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          {/* Sharing & Folders */}
          <TabsContent value="sharing" className="space-y-6">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Share className="w-5 h-5" />
                  Shareable Links & Folders
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-6">
                <div className="text-center py-8">
                  <FolderOpen className="w-16 h-16 text-muted-foreground mx-auto mb-4" />
                  <h3 className="text-xl font-semibold mb-2">No Shared Folders Yet</h3>
                  <p className="text-muted-foreground mb-4">
                    Create folders to organize and share your retuned audio files
                  </p>
                  <Button className="bg-primary hover:bg-primary/90" data-testid="button-create-folder">
                    <FolderOpen className="w-4 h-4 mr-2" />
                    Create New Folder
                  </Button>
                </div>

                <Separator />

                <div className="space-y-4">
                  <h4 className="font-semibold">Sharing Features:</h4>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div className="flex items-center gap-3">
                      <LinkIcon className="w-4 h-4 text-primary" />
                      <span className="text-sm">Secure shareable links with expiration</span>
                    </div>
                    <div className="flex items-center gap-3">
                      <Users className="w-4 h-4 text-primary" />
                      <span className="text-sm">Collaborate with team members</span>
                    </div>
                    <div className="flex items-center gap-3">
                      <Lock className="w-4 h-4 text-primary" />
                      <span className="text-sm">Password-protected downloads</span>
                    </div>
                    <div className="flex items-center gap-3">
                      <Download className="w-4 h-4 text-primary" />
                      <span className="text-sm">Bulk sharing and download analytics</span>
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          {/* White Label Options */}
          <TabsContent value="branding" className="space-y-6">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Palette className="w-5 h-5" />
                  White Label & Branding
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-6">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div className="space-y-4">
                    <h4 className="font-semibold">Custom Branding</h4>
                    <div className="space-y-3">
                      <div>
                        <label className="text-sm font-medium text-muted-foreground">Company Logo</label>
                        <div className="mt-2 border-2 border-dashed border-border rounded-lg p-4 text-center">
                          <Upload className="w-6 h-6 text-muted-foreground mx-auto mb-2" />
                          <p className="text-sm text-muted-foreground">Upload your logo</p>
                        </div>
                      </div>
                      <div>
                        <label className="text-sm font-medium text-muted-foreground">Company Name</label>
                        <input 
                          type="text" 
                          placeholder="Your Company Name" 
                          className="mt-2 w-full px-3 py-2 bg-background border border-border rounded-md"
                          data-testid="input-company-name"
                        />
                      </div>
                    </div>
                  </div>

                  <div className="space-y-4">
                    <h4 className="font-semibold">Custom Domain</h4>
                    <div className="space-y-3">
                      <div>
                        <label className="text-sm font-medium text-muted-foreground">Domain URL</label>
                        <input 
                          type="text" 
                          placeholder="audio.yourcompany.com" 
                          className="mt-2 w-full px-3 py-2 bg-background border border-border rounded-md"
                          data-testid="input-custom-domain"
                        />
                      </div>
                      <Button variant="outline" className="w-full" data-testid="button-configure-domain">
                        <Settings className="w-4 h-4 mr-2" />
                        Configure Domain
                      </Button>
                    </div>
                  </div>
                </div>

                <Separator />

                <div className="bg-muted/50 rounded-lg p-4">
                  <h4 className="font-semibold mb-2">White Label Benefits:</h4>
                  <ul className="text-sm text-muted-foreground space-y-1">
                    <li>• Remove Frequency Shift branding from shared files</li>
                    <li>• Custom email templates for file sharing</li>
                    <li>• Branded download pages for your clients</li>
                    <li>• Custom domain for professional appearance</li>
                  </ul>
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          {/* Support */}
          <TabsContent value="support" className="space-y-6">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Phone className="w-5 h-5" />
                  Studio Support & Concierge
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-6">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <Card className="border-green-500/20 bg-green-500/5">
                    <CardContent className="p-6">
                      <div className="flex items-center gap-3 mb-4">
                        <div className="w-10 h-10 bg-green-500/20 rounded-lg flex items-center justify-center">
                          <Phone className="w-5 h-5 text-green-400" />
                        </div>
                        <div>
                          <h3 className="font-semibold">Phone Support</h3>
                          <p className="text-sm text-muted-foreground">Direct line to our audio experts</p>
                        </div>
                      </div>
                      <p className="text-sm text-muted-foreground mb-4">
                        Get immediate assistance for technical questions, custom processing needs, or workflow optimization.
                      </p>
                      <Button 
                        className="w-full bg-green-600 hover:bg-green-700"
                        onClick={() => handleContactSupport('phone')}
                        data-testid="button-phone-support"
                      >
                        <Phone className="w-4 h-4 mr-2" />
                        Call Studio Support
                      </Button>
                    </CardContent>
                  </Card>

                  <Card className="border-blue-500/20 bg-blue-500/5">
                    <CardContent className="p-6">
                      <div className="flex items-center gap-3 mb-4">
                        <div className="w-10 h-10 bg-blue-500/20 rounded-lg flex items-center justify-center">
                          <MessageCircle className="w-5 h-5 text-blue-400" />
                        </div>
                        <div>
                          <h3 className="font-semibold">Live Chat</h3>
                          <p className="text-sm text-muted-foreground">Real-time chat with specialists</p>
                        </div>
                      </div>
                      <p className="text-sm text-muted-foreground mb-4">
                        Connect instantly with our team for quick questions, feature requests, or troubleshooting.
                      </p>
                      <Button 
                        className="w-full bg-blue-600 hover:bg-blue-700"
                        onClick={() => handleContactSupport('chat')}
                        data-testid="button-chat-support"
                      >
                        <MessageCircle className="w-4 h-4 mr-2" />
                        Start Live Chat
                      </Button>
                    </CardContent>
                  </Card>
                </div>

                <div className="bg-muted/50 rounded-lg p-6">
                  <h4 className="font-semibold mb-3">Studio Support Includes:</h4>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div className="flex items-center gap-3">
                      <div className="w-2 h-2 bg-primary rounded-full"></div>
                      <span className="text-sm">Priority technical support</span>
                    </div>
                    <div className="flex items-center gap-3">
                      <div className="w-2 h-2 bg-primary rounded-full"></div>
                      <span className="text-sm">Custom frequency consulting</span>
                    </div>
                    <div className="flex items-center gap-3">
                      <div className="w-2 h-2 bg-primary rounded-full"></div>
                      <span className="text-sm">Workflow optimization guidance</span>
                    </div>
                    <div className="flex items-center gap-3">
                      <div className="w-2 h-2 bg-primary rounded-full"></div>
                      <span className="text-sm">API integration assistance</span>
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      </div>
    </div>
  );
}