import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { buttonVariants } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { PenSquare, FileText } from "lucide-react";
import Link from "next/link";

export default function ContentPage() {
  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Content Library</h1>
          <p className="text-muted-foreground">
            Manage your drafts, scheduled, and published posts
          </p>
        </div>
        <Link href="/dashboard/compose" className={buttonVariants()}>
          <PenSquare className="h-4 w-4 mr-2" />
          New Post
        </Link>
      </div>

      <Tabs defaultValue="all">
        <TabsList>
          <TabsTrigger value="all">All</TabsTrigger>
          <TabsTrigger value="drafts">Drafts</TabsTrigger>
          <TabsTrigger value="scheduled">Scheduled</TabsTrigger>
          <TabsTrigger value="published">Published</TabsTrigger>
        </TabsList>

        <TabsContent value="all" className="mt-4">
          <Card>
            <CardContent className="flex flex-col items-center justify-center py-16">
              <FileText className="h-12 w-12 text-muted-foreground mb-4" />
              <h3 className="text-lg font-medium">No posts yet</h3>
              <p className="text-muted-foreground text-sm mt-1">
                Create your first post to get started
              </p>
              <Link href="/dashboard/compose" className={buttonVariants({ className: "mt-4" })}>
                Create Post
              </Link>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="drafts" className="mt-4">
          <Card>
            <CardContent className="flex items-center justify-center py-16 text-muted-foreground">
              No drafts
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="scheduled" className="mt-4">
          <Card>
            <CardContent className="flex items-center justify-center py-16 text-muted-foreground">
              No scheduled posts
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="published" className="mt-4">
          <Card>
            <CardContent className="flex items-center justify-center py-16 text-muted-foreground">
              No published posts
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}
