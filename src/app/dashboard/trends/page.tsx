"use client";

import { useEffect, useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { TrendingUp, Sparkles, RefreshCw, Check, X, Loader2, ChevronDown, ChevronUp } from "lucide-react";

type Draft = {
  id: string;
  trendTopic: string;
  trendSource: string;
  confidence: number;
  reasoning: string;
  suggestedText: string;
  platforms: string[];
  status: string;
  createdAt: string;
};

export default function TrendsPage() {
  const [drafts, setDrafts] = useState<Draft[]>([]);
  const [loading, setLoading] = useState(true);
  const [scanning, setScanning] = useState(false);
  const [acting, setActing] = useState<string | null>(null);
  const [expanded, setExpanded] = useState<string | null>(null);

  async function fetchDrafts() {
    setLoading(true);
    const res = await fetch("/api/ai/trends/drafts?status=PENDING");
    const data = await res.json();
    setDrafts(data.drafts || []);
    setLoading(false);
  }

  async function scanNow() {
    setScanning(true);
    try {
      await fetch("/api/ai/trends", { method: "POST" });
      await fetchDrafts();
    } finally {
      setScanning(false);
    }
  }

  async function act(draftId: string, action: "approve" | "reject") {
    setActing(draftId);
    await fetch("/api/ai/trends/drafts", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ draftId, action }),
    });
    setDrafts((prev) => prev.filter((d) => d.id !== draftId));
    setActing(null);
  }

  useEffect(() => { fetchDrafts(); }, []);

  const pending = drafts.filter((d) => d.status === "PENDING");

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Trend Agent</h1>
          <p className="text-muted-foreground">AI-detected trends — review and approve before posting</p>
        </div>
        <Button onClick={scanNow} disabled={scanning}>
          {scanning ? <Loader2 className="h-4 w-4 mr-2 animate-spin" /> : <RefreshCw className="h-4 w-4 mr-2" />}
          {scanning ? "Scanning…" : "Scan Now"}
        </Button>
      </div>

      <div className="grid gap-4 md:grid-cols-3">
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">Pending Review</CardTitle>
          </CardHeader>
          <CardContent><div className="text-2xl font-bold">{pending.length}</div></CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">Agent Status</CardTitle>
          </CardHeader>
          <CardContent>
            <Badge className="bg-green-500/15 text-green-600 dark:text-green-400 border-green-500/30">
              Ready
            </Badge>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">How it works</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-xs text-muted-foreground">Click Scan Now → Claude analyses trends → Review drafts → Approve to send to Compose</p>
          </CardContent>
        </Card>
      </div>

      {loading && (
        <div className="flex items-center justify-center py-16 text-muted-foreground gap-2">
          <Loader2 className="h-5 w-5 animate-spin" /> Loading drafts…
        </div>
      )}

      {!loading && pending.length === 0 && (
        <Card>
          <CardContent className="flex flex-col items-center justify-center py-16 gap-3">
            <Sparkles className="h-12 w-12 text-muted-foreground" />
            <h3 className="text-lg font-medium">No pending drafts</h3>
            <p className="text-sm text-muted-foreground text-center max-w-sm">
              Click <strong>Scan Now</strong> — Claude will analyse current trends and generate draft posts for your approval.
            </p>
            <Button onClick={scanNow} disabled={scanning} className="mt-2">
              {scanning ? <Loader2 className="h-4 w-4 mr-2 animate-spin" /> : <TrendingUp className="h-4 w-4 mr-2" />}
              {scanning ? "Scanning…" : "Scan for Trends"}
            </Button>
          </CardContent>
        </Card>
      )}

      <div className="space-y-3">
        {pending.map((draft) => {
          const isExpanded = expanded === draft.id;
          const isActing = acting === draft.id;
          const confidence = Math.round(draft.confidence * 100);

          return (
            <Card key={draft.id}>
              <CardHeader className="pb-3">
                <div className="flex items-start justify-between gap-4">
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <TrendingUp className="h-4 w-4 text-primary shrink-0" />
                      <span className="font-semibold">{draft.trendTopic}</span>
                      <Badge variant="outline" className="text-xs">
                        {confidence}% confidence
                      </Badge>
                      <span className="text-xs text-muted-foreground">via {draft.trendSource}</span>
                    </div>
                    <p className="text-sm text-muted-foreground mt-1 line-clamp-2">{draft.suggestedText}</p>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <Button size="sm" variant="outline"
                      className="text-destructive hover:text-destructive"
                      onClick={() => act(draft.id, "reject")} disabled={isActing}>
                      {isActing ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <X className="h-3.5 w-3.5" />}
                    </Button>
                    <Button size="sm" onClick={() => act(draft.id, "approve")} disabled={isActing}>
                      {isActing ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Check className="h-3.5 w-3.5 mr-1" />}
                      Approve
                    </Button>
                    <Button size="icon" variant="ghost" className="h-8 w-8"
                      onClick={() => setExpanded(isExpanded ? null : draft.id)}>
                      {isExpanded ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
                    </Button>
                  </div>
                </div>
              </CardHeader>

              {isExpanded && (
                <CardContent className="pt-0 space-y-3 border-t">
                  <div>
                    <p className="text-xs font-medium text-muted-foreground mb-1">Full draft text</p>
                    <p className="text-sm bg-muted/50 rounded-lg p-3 whitespace-pre-wrap">{draft.suggestedText}</p>
                  </div>
                  <div>
                    <p className="text-xs font-medium text-muted-foreground mb-1">Claude's reasoning</p>
                    <p className="text-sm text-muted-foreground">{draft.reasoning}</p>
                  </div>
                  <div className="flex gap-1 flex-wrap">
                    {draft.platforms.map((p) => (
                      <Badge key={p} variant="secondary" className="text-xs">{p}</Badge>
                    ))}
                  </div>
                </CardContent>
              )}
            </Card>
          );
        })}
      </div>
    </div>
  );
}
