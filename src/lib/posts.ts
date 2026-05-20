import { supabase } from "@/integrations/supabase/client";
import type { BlogCardData } from "@/components/blog/BlogCard";

const LIST_SELECT = `
  id, slug, title, excerpt, cover_url, read_time, created_at, tags, featured,
  author:profiles!posts_author_id_fkey(username, full_name, avatar_url),
  category:categories(name, slug)
` as const;

type Row = Omit<BlogCardData, "author" | "category"> & {
  featured?: boolean;
  author: BlogCardData["author"] | { username: string; full_name: string | null; avatar_url: string | null }[] | null;
  category: BlogCardData["category"] | { name: string; slug: string }[] | null;
};

function normalize(rows: Row[] | null): BlogCardData[] {
  return (rows ?? []).map((r) => ({
    ...r,
    author: Array.isArray(r.author) ? r.author[0] ?? null : r.author,
    category: Array.isArray(r.category) ? r.category[0] ?? null : r.category,
  })) as BlogCardData[];
}

export type SortMode = "latest" | "popular" | "liked";

export async function listPosts(opts: {
  search?: string;
  categorySlug?: string;
  tag?: string;
  authorId?: string;
  sort?: SortMode;
  limit?: number;
  offset?: number;
  featuredOnly?: boolean;
}) {
  const { search, categorySlug, tag, authorId, sort = "latest", limit = 12, offset = 0, featuredOnly } = opts;

  let q = supabase
    .from("posts")
    .select(LIST_SELECT, { count: "exact" })
    .eq("published", true);

  if (featuredOnly) q = q.eq("featured", true);
  if (authorId) q = q.eq("author_id", authorId);
  if (tag) q = q.contains("tags", [tag]);
  if (search) q = q.ilike("title", `%${search}%`);
  if (categorySlug) {
    const { data: cat } = await supabase.from("categories").select("id").eq("slug", categorySlug).maybeSingle();
    if (cat) q = q.eq("category_id", cat.id);
  }

  if (sort === "popular") q = q.order("view_count", { ascending: false });
  else q = q.order("created_at", { ascending: false });

  q = q.range(offset, offset + limit - 1);

  const { data, count, error } = await q;
  if (error) throw error;

  const posts = normalize(data as Row[] | null);

  // attach like + comment counts (lightweight)
  const ids = posts.map((p) => p.id);
  if (ids.length) {
    const [{ data: likes }, { data: comments }] = await Promise.all([
      supabase.from("post_likes").select("post_id").in("post_id", ids),
      supabase.from("comments").select("post_id").in("post_id", ids),
    ]);
    const likeCount = new Map<string, number>();
    likes?.forEach((l) => likeCount.set(l.post_id, (likeCount.get(l.post_id) ?? 0) + 1));
    const commentCount = new Map<string, number>();
    comments?.forEach((c) => commentCount.set(c.post_id, (commentCount.get(c.post_id) ?? 0) + 1));
    posts.forEach((p) => {
      p.like_count = likeCount.get(p.id) ?? 0;
      p.comment_count = commentCount.get(p.id) ?? 0;
    });
    if (sort === "liked") posts.sort((a, b) => (b.like_count ?? 0) - (a.like_count ?? 0));
  }

  return { posts, count: count ?? 0 };
}

export async function getPostBySlug(slug: string) {
  const { data, error } = await supabase
    .from("posts")
    .select(`
      *,
      author:profiles!posts_author_id_fkey(id, username, full_name, avatar_url, bio),
      category:categories(name, slug)
    `)
    .eq("slug", slug)
    .maybeSingle();
  if (error) throw error;
  return data;
}

export async function incrementView(postId: string) {
  const { data } = await supabase.from("posts").select("view_count").eq("id", postId).maybeSingle();
  if (data) {
    await supabase.from("posts").update({ view_count: (data.view_count ?? 0) + 1 }).eq("id", postId);
  }
}
