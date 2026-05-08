"use client";

import { useEffect, useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Users, Eye, Video, ExternalLink, Loader2, RefreshCw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { YouTubeIcon } from "@/components/icons";
import Image from "next/image";

type YouTubeData = {
  channelName: string;
  channelThumbnail: string;
  subscribers: number;
  totalViews: number;
  videoCount: number;
  recentVideos: {
    id: string;
    title: string;
    thumbnail: string;
    publishedAt: string;
    url: string;
  }[];
};

function fmt(n: number) {
  if (n >= 1_000_000) return (n / 1_000_000).toFixed(1) + "M";
  if (n >= 1_000) return (n / 1_000).toFixed(1) + "K";
  return n.toString();
}

export default function DashboardPage() {
  const [yt, setYt] = useState<YouTubeData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  async function loadYT() {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/analytics/youtube");
      if (!res.ok) {
        const d = await res.json();
        setError(d.error || "Failed to load");
      } else {
        setYt(await res.json());
      }
    } catch {
      setError("Failed to load analytics");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => { loadYT(); }, []);

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Dashboard</h1>
          <p className="text-muted-foreground">YouTube channel overview</p>
        </div>
        <Button variant="outline" size="sm" onClick={loadYT} disabled={loading}>
          <RefreshCw className={`h-4 w-4 mr-2 ${loading ? "animate-spin" : ""}`} />
          Refresh
        </Button>
      </div>

      {loading && (
        <div className="flex items-center justify-center py-20 text-muted-foreground gap-2">
          <Loader2 className="h-5 w-5 animate-spin" />
          Loading YouTube analytics…
        </div>
      )}

      {!loading && error && (
        <Card>
          <CardContent className="flex flex-col items-center justify-center py-16 gap-3 text-muted-foreground">
            <YouTubeIcon className="h-10 w-10 text-red-500" />
            <p className="text-sm">{error === "YouTube not connected"
              ? "YouTube not connected yet."
              : error}
            </p>
            {error === "YouTube not connected" && (
              <a href="/dashboard/settings/connections" className="text-primary text-sm underline">
                Connect YouTube →
              </a>
            )}
          </CardContent>
        </Card>
      )}

      {!loading && yt && (
        <>
          {/* Channel header */}
          <div className="flex items-center gap-4">
            {yt.channelThumbnail && (
              <Image
                src={yt.channelThumbnail}
                alt={yt.channelName}
                width={48}
                height={48}
                className="rounded-full"
              />
            )}
            <div>
              <p className="font-semibold text-lg">{yt.channelName}</p>
              <div className="flex items-center gap-1 text-xs text-muted-foreground">
                <YouTubeIcon className="h-3.5 w-3.5 text-red-500" />
                YouTube Channel
              </div>
            </div>
          </div>

          {/* Stats */}
          <div className="grid gap-4 md:grid-cols-3">
            <Card>
              <CardHeader className="flex flex-row items-center justify-between pb-2">
                <CardTitle className="text-sm font-medium text-muted-foreground">Subscribers</CardTitle>
                <Users className="h-4 w-4 text-muted-foreground" />
              </CardHeader>
              <CardContent>
                <div className="text-3xl font-bold">{fmt(yt.subscribers)}</div>
              </CardContent>
            </Card>
            <Card>
              <CardHeader className="flex flex-row items-center justify-between pb-2">
                <CardTitle className="text-sm font-medium text-muted-foreground">Total Views</CardTitle>
                <Eye className="h-4 w-4 text-muted-foreground" />
              </CardHeader>
              <CardContent>
                <div className="text-3xl font-bold">{fmt(yt.totalViews)}</div>
              </CardContent>
            </Card>
            <Card>
              <CardHeader className="flex flex-row items-center justify-between pb-2">
                <CardTitle className="text-sm font-medium text-muted-foreground">Videos</CardTitle>
                <Video className="h-4 w-4 text-muted-foreground" />
              </CardHeader>
              <CardContent>
                <div className="text-3xl font-bold">{fmt(yt.videoCount)}</div>
              </CardContent>
            </Card>
          </div>

          {/* Recent videos */}
          {yt.recentVideos.length > 0 && (
            <Card>
              <CardHeader>
                <CardTitle className="text-base">Recent Videos</CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                {yt.recentVideos.map((v) => (
                  <a
                    key={v.id}
                    href={v.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex items-center gap-3 rounded-lg hover:bg-muted/50 p-2 -mx-2 transition-colors group"
                  >
                    {v.thumbnail && (
                      <Image
                        src={v.thumbnail}
                        alt={v.title}
                        width={112}
                        height={63}
                        className="rounded object-cover shrink-0"
                      />
                    )}
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium line-clamp-2">{v.title}</p>
                      <p className="text-xs text-muted-foreground mt-0.5">
                        {new Date(v.publishedAt).toLocaleDateString()}
                      </p>
                    </div>
                    <ExternalLink className="h-4 w-4 text-muted-foreground shrink-0 opacity-0 group-hover:opacity-100 transition-opacity" />
                  </a>
                ))}
              </CardContent>
            </Card>
          )}
        </>
      )}
    </div>
  );
}
