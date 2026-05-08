"use client";

import { useEffect, useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { ExternalLink, CheckCircle2, Unlink, Loader2 } from "lucide-react";
import { LinkedInIcon, XIcon, YouTubeIcon, InstagramIcon } from "@/components/icons";
import { useSearchParams } from "next/navigation";

const platformConfigs = [
  {
    id: "LINKEDIN",
    name: "LinkedIn",
    icon: LinkedInIcon,
    description: "Share professional content and articles",
    color: "text-blue-600",
    bgColor: "bg-blue-50 dark:bg-blue-950",
  },
  {
    id: "TWITTER",
    name: "X / Twitter",
    icon: XIcon,
    description: "Post tweets and engage with your audience",
    color: "text-neutral-900 dark:text-neutral-100",
    bgColor: "bg-neutral-50 dark:bg-neutral-900",
  },
  {
    id: "YOUTUBE",
    name: "YouTube",
    icon: YouTubeIcon,
    description: "Upload videos and manage your channel",
    color: "text-red-600",
    bgColor: "bg-red-50 dark:bg-red-950",
  },
  {
    id: "INSTAGRAM",
    name: "Instagram",
    icon: InstagramIcon,
    description: "Share photos, reels, and stories",
    color: "text-pink-600",
    bgColor: "bg-pink-50 dark:bg-pink-950",
  },
];

type Connection = {
  platform: string;
  platformUsername: string | null;
  platformUserId: string;
  connectedAt: string | null;
};

export default function ConnectionsPage() {
  const searchParams = useSearchParams();
  const [connections, setConnections] = useState<Connection[]>([]);
  const [loading, setLoading] = useState(true);
  const [disconnecting, setDisconnecting] = useState<string | null>(null);

  const justConnected = searchParams.get("connected");

  useEffect(() => {
    fetchConnections();
  }, []);

  async function fetchConnections() {
    setLoading(true);
    const res = await fetch("/api/connections/status");
    const data = await res.json();
    setConnections(data.connections || []);
    setLoading(false);
  }

  async function handleDisconnect(platformId: string) {
    setDisconnecting(platformId);
    await fetch("/api/connections/status", {
      method: "DELETE",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ platform: platformId }),
    });
    await fetchConnections();
    setDisconnecting(null);
  }

  function getConnection(platformId: string) {
    return connections.find((c) => c.platform === platformId);
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold tracking-tight">Platform Connections</h1>
        <p className="text-muted-foreground">
          Connect your social media accounts to start posting
        </p>
      </div>

      {justConnected && (
        <div className="flex items-center gap-2 bg-green-500/10 text-green-600 dark:text-green-400 border border-green-500/20 rounded-lg px-4 py-3 text-sm">
          <CheckCircle2 className="h-4 w-4 shrink-0" />
          <span>
            <strong className="capitalize">{justConnected}</strong> connected successfully! Analytics and posting are now available.
          </span>
        </div>
      )}

      <div className="grid gap-4 md:grid-cols-2">
        {platformConfigs.map((platform) => {
          const conn = getConnection(platform.id);
          const isConnected = !!conn;
          const isDisconnecting = disconnecting === platform.id;

          return (
            <Card key={platform.id} className={isConnected ? "border-green-500/30" : ""}>
              <CardHeader className="flex flex-row items-start gap-4">
                <div className={`p-3 rounded-lg ${platform.bgColor}`}>
                  <platform.icon className={`h-6 w-6 ${platform.color}`} />
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center justify-between gap-2">
                    <CardTitle className="text-lg">{platform.name}</CardTitle>
                    {loading ? (
                      <Badge variant="outline" className="text-xs shrink-0">
                        <Loader2 className="h-3 w-3 animate-spin mr-1" />
                        Loading
                      </Badge>
                    ) : isConnected ? (
                      <Badge className="text-xs bg-green-500/15 text-green-600 dark:text-green-400 border-green-500/30 shrink-0">
                        <CheckCircle2 className="h-3 w-3 mr-1" />
                        Connected
                      </Badge>
                    ) : (
                      <Badge variant="outline" className="text-xs shrink-0">
                        Not connected
                      </Badge>
                    )}
                  </div>
                  <p className="text-sm text-muted-foreground mt-1">
                    {platform.description}
                  </p>
                  {isConnected && conn.platformUsername && (
                    <p className="text-xs text-muted-foreground mt-1 truncate">
                      @{conn.platformUsername}
                    </p>
                  )}
                </div>
              </CardHeader>
              <CardContent>
                {isConnected ? (
                  <Button
                    variant="outline"
                    className="w-full text-destructive hover:text-destructive"
                    onClick={() => handleDisconnect(platform.id)}
                    disabled={isDisconnecting}
                  >
                    {isDisconnecting ? (
                      <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                    ) : (
                      <Unlink className="h-4 w-4 mr-2" />
                    )}
                    Disconnect {platform.name}
                  </Button>
                ) : (
                  <Button
                    onClick={() => { window.location.href = `/api/connections/${platform.id.toLowerCase()}`; }}
                    className="w-full"
                  >
                    <ExternalLink className="h-4 w-4 mr-2" />
                    Connect {platform.name}
                  </Button>
                )}
              </CardContent>
            </Card>
          );
        })}
      </div>
    </div>
  );
}
