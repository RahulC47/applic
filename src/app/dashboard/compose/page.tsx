"use client";

import { useState, useRef } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Wand2, Upload, Send, X, Film, ImageIcon, Loader2, CheckCircle2 } from "lucide-react";
import { LinkedInIcon, XIcon, YouTubeIcon, InstagramIcon } from "@/components/icons";

const platforms = [
  { id: "LINKEDIN", label: "LinkedIn", icon: LinkedInIcon },
  { id: "TWITTER", label: "X / Twitter", icon: XIcon },
  { id: "YOUTUBE", label: "YouTube", icon: YouTubeIcon },
  { id: "INSTAGRAM", label: "Instagram", icon: InstagramIcon },
];

type MediaFile = { file: File; previewUrl: string; type: "image" | "video" };
type Status = "idle" | "generating" | "publishing" | "success" | "error";

export default function ComposePage() {
  const [content, setContent] = useState("");
  const [selectedPlatforms, setSelectedPlatforms] = useState<string[]>(["YOUTUBE"]);
  const [generatedCaptions, setGeneratedCaptions] = useState<Record<string, string>>({});
  const [media, setMedia] = useState<MediaFile | null>(null);
  const [status, setStatus] = useState<Status>("idle");
  const [statusMsg, setStatusMsg] = useState("");
  const fileInputRef = useRef<HTMLInputElement>(null);

  const togglePlatform = (id: string) =>
    setSelectedPlatforms((prev) =>
      prev.includes(id) ? prev.filter((p) => p !== id) : [...prev, id]
    );

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const type = file.type.startsWith("video/") ? "video" : "image";
    if (media) URL.revokeObjectURL(media.previewUrl);
    setMedia({ file, previewUrl: URL.createObjectURL(file), type });
  };

  const removeMedia = () => {
    if (media) URL.revokeObjectURL(media.previewUrl);
    setMedia(null);
    if (fileInputRef.current) fileInputRef.current.value = "";
  };

  const generateCaptions = async () => {
    if (!content || selectedPlatforms.length === 0) return;
    setStatus("generating");
    try {
      const res = await fetch("/api/ai/captions", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          textContent: content,
          platforms: selectedPlatforms,
          mediaType: media?.type === "video" ? "VIDEO" : media ? "IMAGE" : null,
        }),
      });
      if (res.ok) setGeneratedCaptions((await res.json()).captions);
    } finally {
      setStatus("idle");
    }
  };

  const publishNow = async () => {
    if (selectedPlatforms.length === 0) return;
    setStatus("publishing");
    setStatusMsg("Saving post…");
    try {
      // 1. Create post
      const postRes = await fetch("/api/posts", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          textContent: content,
          mediaType: media?.type === "video" ? "VIDEO" : media ? "IMAGE" : null,
        }),
      });
      if (!postRes.ok) throw new Error("Failed to save post");
      const { post } = await postRes.json();

      // 2. Publish
      setStatusMsg("Publishing…");
      const pubRes = await fetch(`/api/posts/${post.id}/publish`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ platforms: selectedPlatforms }),
      });
      if (!pubRes.ok) throw new Error("Publishing failed");

      setStatus("success");
      setStatusMsg("Published successfully!");
      setContent("");
      setGeneratedCaptions({});
      removeMedia();
      setTimeout(() => setStatus("idle"), 4000);
    } catch (err) {
      setStatus("error");
      setStatusMsg(err instanceof Error ? err.message : "Something went wrong");
      setTimeout(() => setStatus("idle"), 4000);
    }
  };

  const isGenerating = status === "generating";
  const isPublishing = status === "publishing";
  const busy = isGenerating || isPublishing;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold tracking-tight">Compose</h1>
        <p className="text-muted-foreground">Create and publish posts across your platforms</p>
      </div>

      {status === "success" && (
        <div className="flex items-center gap-2 bg-green-500/10 text-green-600 dark:text-green-400 border border-green-500/20 rounded-lg px-4 py-3 text-sm">
          <CheckCircle2 className="h-4 w-4 shrink-0" />
          {statusMsg}
        </div>
      )}
      {status === "error" && (
        <div className="flex items-center gap-2 bg-destructive/10 text-destructive border border-destructive/20 rounded-lg px-4 py-3 text-sm">
          {statusMsg}
        </div>
      )}

      <div className="grid gap-6 lg:grid-cols-2">
        {/* Left */}
        <div className="space-y-4">
          <Card>
            <CardHeader><CardTitle className="text-lg">Your Content</CardTitle></CardHeader>
            <CardContent className="space-y-4">
              <Textarea
                placeholder="What do you want to share?"
                className="min-h-40 resize-none"
                value={content}
                onChange={(e) => setContent(e.target.value)}
                disabled={busy}
              />

              {media && (
                <div className="relative rounded-lg overflow-hidden border bg-muted">
                  {media.type === "video" ? (
                    <video src={media.previewUrl} className="w-full max-h-48 object-cover" controls />
                  ) : (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={media.previewUrl} alt="Preview" className="w-full max-h-48 object-cover" />
                  )}
                  <button onClick={removeMedia}
                    className="absolute top-2 right-2 rounded-full bg-black/60 p-1 text-white hover:bg-black/80">
                    <X className="h-4 w-4" />
                  </button>
                  <div className="absolute bottom-2 left-2 flex items-center gap-1 rounded-full bg-black/60 px-2 py-0.5 text-xs text-white">
                    {media.type === "video" ? <Film className="h-3 w-3" /> : <ImageIcon className="h-3 w-3" />}
                    {media.file.name}
                  </div>
                </div>
              )}

              <input ref={fileInputRef} type="file" accept="image/*,video/*" className="hidden" onChange={handleFileChange} />
              <div className="flex items-center gap-2">
                <Button variant="outline" size="sm" onClick={() => fileInputRef.current?.click()} disabled={busy}>
                  <Upload className="h-4 w-4 mr-2" />
                  {media ? "Change Media" : "Upload Media"}
                </Button>
                <span className="text-xs text-muted-foreground">Images or videos</span>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader><CardTitle className="text-lg">Target Platforms</CardTitle></CardHeader>
            <CardContent>
              <div className="flex flex-wrap gap-2">
                {platforms.map((p) => (
                  <Badge key={p.id}
                    variant={selectedPlatforms.includes(p.id) ? "default" : "outline"}
                    className="cursor-pointer px-3 py-1.5 text-sm gap-1.5"
                    onClick={() => !busy && togglePlatform(p.id)}>
                    <p.icon className="h-3.5 w-3.5" />
                    {p.label}
                  </Badge>
                ))}
              </div>
            </CardContent>
          </Card>

          <Button onClick={generateCaptions}
            disabled={!content || selectedPlatforms.length === 0 || busy}
            className="w-full" variant="outline">
            {isGenerating ? <Loader2 className="h-4 w-4 mr-2 animate-spin" /> : <Wand2 className="h-4 w-4 mr-2" />}
            {isGenerating ? "Generating…" : "Generate AI Captions"}
          </Button>
        </div>

        {/* Right */}
        <div className="space-y-4">
          <Card>
            <CardHeader><CardTitle className="text-lg">Platform Previews</CardTitle></CardHeader>
            <CardContent>
              {selectedPlatforms.length === 0 ? (
                <p className="text-muted-foreground text-sm py-8 text-center">Select platforms above</p>
              ) : (
                <Tabs defaultValue={selectedPlatforms[0]}>
                  <TabsList className="w-full">
                    {selectedPlatforms.map((id) => {
                      const p = platforms.find((p) => p.id === id)!;
                      return (
                        <TabsTrigger key={id} value={id} className="flex-1 gap-1.5">
                          <p.icon className="h-3.5 w-3.5" />{p.label}
                        </TabsTrigger>
                      );
                    })}
                  </TabsList>
                  {selectedPlatforms.map((id) => (
                    <TabsContent key={id} value={id}>
                      <Textarea
                        className="min-h-48 resize-none mt-2"
                        placeholder={`Caption for ${platforms.find((p) => p.id === id)?.label} will appear here…`}
                        value={generatedCaptions[id] || ""}
                        onChange={(e) => setGeneratedCaptions((prev) => ({ ...prev, [id]: e.target.value }))}
                        disabled={busy}
                      />
                    </TabsContent>
                  ))}
                </Tabs>
              )}
            </CardContent>
          </Card>

          <Button className="w-full" onClick={publishNow}
            disabled={selectedPlatforms.length === 0 || !content || busy}>
            {isPublishing
              ? <><Loader2 className="h-4 w-4 mr-2 animate-spin" />{statusMsg}</>
              : <><Send className="h-4 w-4 mr-2" />Publish Now</>}
          </Button>
        </div>
      </div>
    </div>
  );
}
