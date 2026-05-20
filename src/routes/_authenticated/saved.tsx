import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/context/AuthContext";
import { BlogCard, BlogCardSkeleton, type BlogCardData } from "@/components/blog/BlogCard";
import { Bookmark } from "lucide-react";

export const Route = createFileRoute("/_authenticated/saved")({
  component: SavedPage,
  head: () => ({ meta: [{ title: "Saved — Inkwell" }] }),
});

function SavedPage() {
  const { user } = useAuth();

  const { data, isLoading } = useQuery({
    queryKey: ["saved-posts", user?.id],
    queryFn: async () => {
      const { data: saves } = await supabase.from("post_saves").select("post_id").eq("user_id", user!.id);
      const ids = saves?.map((s) => s.post_id) ?? [];
      if (!ids.length) return [];
      const { data: posts } = await supabase
        .from("posts")
        .select("id, slug, title, excerpt, cover_url, read_time, created_at, tags, author_id, category_id")
        .in("id", ids);
      const authorIds = [...new Set((posts ?? []).map((p) => p.author_id))];
      const { data: authors } = await supabase.from("profiles").select("id, username, full_name, avatar_url").in("id", authorIds);
      const amap = new Map(authors?.map((a) => [a.id, a]) ?? []);
      return (posts ?? []).map((p) => ({
        ...p,
        author: amap.get(p.author_id) ?? null,
        category: null,
      })) as BlogCardData[];
    },
    enabled: !!user,
  });

  return (
    <div className="container max-w-6xl mx-auto px-4 py-10">
      <h1 className="text-3xl font-bold flex items-center gap-2 mb-8"><Bookmark className="h-6 w-6" /> Saved stories</h1>
      {isLoading ? (
        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
          {Array.from({ length: 3 }).map((_, i) => <BlogCardSkeleton key={i} />)}
        </div>
      ) : !data?.length ? (
        <div className="text-center py-16 border rounded-xl">
          <p className="text-muted-foreground">No saved stories yet.</p>
          <Link to="/blogs" className="text-primary hover:underline text-sm mt-2 inline-block">Browse stories</Link>
        </div>
      ) : (
        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
          {data.map((p) => <BlogCard key={p.id} post={p} />)}
        </div>
      )}
    </div>
  );
}
