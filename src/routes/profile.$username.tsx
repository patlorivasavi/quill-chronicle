import { createFileRoute } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { listPosts } from "@/lib/posts";
import { BlogCard, BlogCardSkeleton } from "@/components/blog/BlogCard";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { initialsOf } from "@/lib/blog-utils";

export const Route = createFileRoute("/profile/$username")({
  component: ProfilePage,
});

function ProfilePage() {
  const { username } = Route.useParams();

  const { data: profile, isLoading: pl } = useQuery({
    queryKey: ["profile", username],
    queryFn: async () => {
      const { data } = await supabase.from("profiles").select("*").eq("username", username).maybeSingle();
      return data;
    },
  });

  const { data: postsData, isLoading: po } = useQuery({
    queryKey: ["author-posts", profile?.id],
    queryFn: () => listPosts({ authorId: profile!.id, limit: 24 }),
    enabled: !!profile?.id,
  });

  if (pl) return <div className="container max-w-4xl mx-auto px-4 py-10">Loading...</div>;
  if (!profile) return <div className="container max-w-4xl mx-auto px-4 py-10">User not found.</div>;

  return (
    <div className="container max-w-4xl mx-auto px-4 py-10">
      <div className="flex items-center gap-5 pb-8 border-b">
        <Avatar className="h-20 w-20">
          <AvatarImage src={profile.avatar_url ?? undefined} />
          <AvatarFallback className="text-xl">{initialsOf(profile.full_name ?? profile.username)}</AvatarFallback>
        </Avatar>
        <div>
          <h1 className="text-2xl font-bold">{profile.full_name ?? profile.username}</h1>
          <p className="text-muted-foreground">@{profile.username}</p>
          {profile.bio && <p className="mt-2 text-sm max-w-lg">{profile.bio}</p>}
        </div>
      </div>

      <h2 className="text-xl font-semibold mt-8 mb-4">Stories</h2>
      {po ? (
        <div className="grid md:grid-cols-2 gap-6">
          {Array.from({ length: 2 }).map((_, i) => <BlogCardSkeleton key={i} />)}
        </div>
      ) : !postsData?.posts.length ? (
        <p className="text-muted-foreground py-8 text-center">No published stories yet.</p>
      ) : (
        <div className="grid md:grid-cols-2 gap-6">
          {postsData.posts.map((p) => <BlogCard key={p.id} post={p} />)}
        </div>
      )}
    </div>
  );
}
