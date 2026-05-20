import { createFileRoute, Link, useNavigate, notFound } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useEffect, useState } from "react";
import { getPostBySlug, incrementView } from "@/lib/posts";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/context/AuthContext";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Textarea } from "@/components/ui/textarea";
import { Heart, Bookmark, Clock, Eye, MessageCircle, Trash2, Pencil } from "lucide-react";
import { formatDate, initialsOf } from "@/lib/blog-utils";
import { toast } from "sonner";

export const Route = createFileRoute("/blogs/$slug")({
  component: PostPage,
});

function PostPage() {
  const { slug } = Route.useParams();
  const { user, isAdmin } = useAuth();
  const navigate = useNavigate();
  const qc = useQueryClient();

  const { data: post, isLoading } = useQuery({
    queryKey: ["post", slug],
    queryFn: async () => {
      const p = await getPostBySlug(slug);
      if (!p) throw notFound();
      return p;
    },
  });

  useEffect(() => { if (post?.id) incrementView(post.id); }, [post?.id]);

  const { data: likes } = useQuery({
    queryKey: ["likes", post?.id],
    queryFn: async () => {
      const { data } = await supabase.from("post_likes").select("user_id").eq("post_id", post!.id);
      return data ?? [];
    },
    enabled: !!post?.id,
  });

  const { data: saved } = useQuery({
    queryKey: ["saved", post?.id, user?.id],
    queryFn: async () => {
      if (!user) return false;
      const { data } = await supabase.from("post_saves").select("post_id").eq("post_id", post!.id).eq("user_id", user.id).maybeSingle();
      return !!data;
    },
    enabled: !!post?.id && !!user,
  });

  const liked = !!user && !!likes?.find((l) => l.user_id === user.id);
  const likeCount = likes?.length ?? 0;

  const toggleLike = async () => {
    if (!user) { navigate({ to: "/login" }); return; }
    if (liked) {
      await supabase.from("post_likes").delete().eq("post_id", post!.id).eq("user_id", user.id);
    } else {
      await supabase.from("post_likes").insert({ post_id: post!.id, user_id: user.id });
    }
    qc.invalidateQueries({ queryKey: ["likes", post!.id] });
  };

  const toggleSave = async () => {
    if (!user) { navigate({ to: "/login" }); return; }
    if (saved) {
      await supabase.from("post_saves").delete().eq("post_id", post!.id).eq("user_id", user.id);
      toast.success("Removed from saved");
    } else {
      await supabase.from("post_saves").insert({ post_id: post!.id, user_id: user.id });
      toast.success("Saved!");
    }
    qc.invalidateQueries({ queryKey: ["saved", post!.id, user.id] });
  };

  const deletePost = async () => {
    if (!confirm("Delete this post?")) return;
    await supabase.from("posts").delete().eq("id", post!.id);
    toast.success("Post deleted");
    navigate({ to: "/blogs" });
  };

  if (isLoading) return <div className="container max-w-3xl mx-auto px-4 py-12">Loading...</div>;
  if (!post) return null;

  const canEdit = user && (user.id === post.author_id || isAdmin);

  return (
    <article className="container max-w-3xl mx-auto px-4 py-10">
      {post.category && <Badge variant="secondary" className="mb-4">{post.category.name}</Badge>}
      <h1 className="text-4xl md:text-5xl font-bold tracking-tight leading-tight">{post.title}</h1>
      {post.excerpt && <p className="mt-4 text-xl text-muted-foreground">{post.excerpt}</p>}

      <div className="flex items-center justify-between mt-8 pb-6 border-b">
        <Link to="/profile/$username" params={{ username: post.author?.username ?? "" }} className="flex items-center gap-3">
          <Avatar className="h-11 w-11">
            <AvatarImage src={post.author?.avatar_url ?? undefined} />
            <AvatarFallback>{initialsOf(post.author?.full_name ?? post.author?.username)}</AvatarFallback>
          </Avatar>
          <div>
            <div className="font-medium">{post.author?.full_name ?? post.author?.username}</div>
            <div className="text-xs text-muted-foreground flex items-center gap-3">
              <span>{formatDate(post.created_at)}</span>
              <span className="flex items-center gap-1"><Clock className="h-3 w-3" />{post.read_time} min read</span>
              <span className="flex items-center gap-1"><Eye className="h-3 w-3" />{post.view_count}</span>
            </div>
          </div>
        </Link>
        {canEdit && (
          <div className="flex gap-2">
            <Button asChild size="sm" variant="outline"><Link to="/edit/$slug" params={{ slug: post.slug }}><Pencil className="h-4 w-4" /></Link></Button>
            <Button size="sm" variant="outline" onClick={deletePost}><Trash2 className="h-4 w-4" /></Button>
          </div>
        )}
      </div>

      {post.cover_url && (
        <img src={post.cover_url} alt={post.title} className="w-full rounded-xl my-8" />
      )}

      <div className="prose-blog whitespace-pre-wrap">{post.content}</div>

      {post.tags && post.tags.length > 0 && (
        <div className="flex flex-wrap gap-2 mt-10">
          {post.tags.map((t: string) => <Badge key={t} variant="outline">#{t}</Badge>)}
        </div>
      )}

      <div className="flex items-center gap-3 mt-10 pt-6 border-t">
        <Button onClick={toggleLike} variant={liked ? "default" : "outline"} size="sm">
          <Heart className={`h-4 w-4 ${liked ? "fill-current" : ""}`} /> {likeCount}
        </Button>
        <Button onClick={toggleSave} variant={saved ? "default" : "outline"} size="sm">
          <Bookmark className={`h-4 w-4 ${saved ? "fill-current" : ""}`} /> {saved ? "Saved" : "Save"}
        </Button>
      </div>

      <CommentSection postId={post.id} />
    </article>
  );
}

function CommentSection({ postId }: { postId: string }) {
  const { user, profile, isAdmin } = useAuth();
  const qc = useQueryClient();
  const [text, setText] = useState("");

  const { data: comments } = useQuery({
    queryKey: ["comments", postId],
    queryFn: async () => {
      const { data: rows } = await supabase
        .from("comments")
        .select("*")
        .eq("post_id", postId)
        .order("created_at", { ascending: false });
      const ids = [...new Set((rows ?? []).map((r) => r.author_id))];
      const { data: authors } = ids.length
        ? await supabase.from("profiles").select("id, username, full_name, avatar_url").in("id", ids)
        : { data: [] };
      const amap = new Map(authors?.map((a) => [a.id, a]) ?? []);
      return (rows ?? []).map((r) => ({ ...r, author: amap.get(r.author_id) }));
    },
  });

  const submit = async () => {
    if (!user || !text.trim()) return;
    const { error } = await supabase.from("comments").insert({ post_id: postId, author_id: user.id, content: text.trim() });
    if (error) { toast.error(error.message); return; }
    setText("");
    qc.invalidateQueries({ queryKey: ["comments", postId] });
  };

  const remove = async (id: string) => {
    await supabase.from("comments").delete().eq("id", id);
    qc.invalidateQueries({ queryKey: ["comments", postId] });
  };

  return (
    <section className="mt-12 pt-8 border-t">
      <h2 className="text-2xl font-bold mb-6 flex items-center gap-2">
        <MessageCircle className="h-5 w-5" /> Comments ({comments?.length ?? 0})
      </h2>

      {user ? (
        <div className="flex gap-3 mb-8">
          <Avatar className="h-9 w-9 shrink-0">
            <AvatarImage src={profile?.avatar_url ?? undefined} />
            <AvatarFallback>{initialsOf(profile?.full_name ?? profile?.username)}</AvatarFallback>
          </Avatar>
          <div className="flex-1">
            <Textarea value={text} onChange={(e) => setText(e.target.value)} placeholder="Share your thoughts..." rows={3} />
            <Button onClick={submit} className="mt-2" size="sm" disabled={!text.trim()}>Post comment</Button>
          </div>
        </div>
      ) : (
        <div className="mb-8 p-4 border rounded-lg text-sm text-muted-foreground text-center">
          <Link to="/login" className="text-primary hover:underline">Sign in</Link> to leave a comment.
        </div>
      )}

      <div className="space-y-6">
        {comments?.map((c) => (
          <div key={c.id} className="flex gap-3">
            <Avatar className="h-9 w-9 shrink-0">
              <AvatarImage src={c.author?.avatar_url ?? undefined} />
              <AvatarFallback>{initialsOf(c.author?.full_name ?? c.author?.username)}</AvatarFallback>
            </Avatar>
            <div className="flex-1 min-w-0">
              <div className="flex items-center justify-between gap-2">
                <div className="text-sm">
                  <span className="font-medium">{c.author?.full_name ?? c.author?.username ?? "User"}</span>
                  <span className="text-muted-foreground ml-2 text-xs">{formatDate(c.created_at)}</span>
                </div>
                {(user?.id === c.author_id || isAdmin) && (
                  <button onClick={() => remove(c.id)} className="text-muted-foreground hover:text-destructive">
                    <Trash2 className="h-4 w-4" />
                  </button>
                )}
              </div>
              <p className="mt-1 text-sm whitespace-pre-wrap">{c.content}</p>
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}
