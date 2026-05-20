import { supabase } from "@/integrations/supabase/client";
import type { BlogCardData } from "@/components/blog/BlogCard";

export type SortMode = "latest" | "popular" | "liked";

type PostRow = {
  id: string;
  slug: string;
  title: string;
  excerpt: string | null;
  cover_url: string | null;
  read_time: number;
  created_at: string;
  tags: string[] | null;
  author_id: string;
  category_id: string | null;
  featured?: boolean;
};

async function attachRelations(rows: PostRow[]): Promise<BlogCardData[]> {
  if (rows.length === 0) return [];
  const authorIds = [...new Set(rows.map((r) => r.author_id))];
  const categoryIds = [...new Set(rows.map((r) => r.category_id).filter(Boolean))] as string[];
  const postIds = rows.map((r) => r.id);

  const [{ data: authors }, { data: cats }, { data: likes }, { data: comments }] = await Promise.all([
    supabase.from("profiles").select("id, username, full_name, avatar_url").in("id", authorIds),
    categoryIds.length
      ? supabase.from("categories").select("id, name, slug").in("id", categoryIds)
      : Promise.resolve({ data: [] as { id: string; name: string; slug: string }[] }),
    supabase.from("post_likes").select("post_id").in("post_id", postIds),
    supabase.from("comments").select("post_id").in("post_id", postIds),
  ]);

  const authorMap = new Map(authors?.map((a) => [a.id, a]) ?? []);
  const catMap = new Map(cats?.map((c) => [c.id, c]) ?? []);
  const likeCount = new Map<string, number>();
  likes?.forEach((l) => likeCount.set(l.post_id, (likeCount.get(l.post_id) ?? 0) + 1));
  const commentCount = new Map<string, number>();
  comments?.forEach((c) => commentCount.set(c.post_id, (commentCount.get(c.post_id) ?? 0) + 1));

  return rows.map((r) => {
    const author = authorMap.get(r.author_id);
    const cat = r.category_id ? catMap.get(r.category_id) : null;
    return {
      id: r.id,
      slug: r.slug,
      title: r.title,
      excerpt: r.excerpt,
      cover_url: r.cover_url,
      read_time: r.read_time,
      created_at: r.created_at,
      tags: r.tags,
      author: author
        ? { username: author.username, full_name: author.full_name, avatar_url: author.avatar_url }
        : null,
      category: cat ? { name: cat.name, slug: cat.slug } : null,
      like_count: likeCount.get(r.id) ?? 0,
      comment_count: commentCount.get(r.id) ?? 0,
    };
  });
}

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
    .select("id, slug, title, excerpt, cover_url, read_time, created_at, tags, author_id, category_id, featured, view_count", { count: "exact" })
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

  const posts = await attachRelations((data ?? []) as PostRow[]);
  if (sort === "liked") posts.sort((a, b) => (b.like_count ?? 0) - (a.like_count ?? 0));
  return { posts, count: count ?? 0 };
}

export async function getPostBySlug(slug: string) {
  const { data: post, error } = await supabase
    .from("posts")
    .select("*")
    .eq("slug", slug)
    .maybeSingle();
  if (error) throw error;
  if (!post) return null;

  const [{ data: author }, { data: category }] = await Promise.all([
    supabase.from("profiles").select("id, username, full_name, avatar_url, bio").eq("id", post.author_id).maybeSingle(),
    post.category_id
      ? supabase.from("categories").select("id, name, slug").eq("id", post.category_id).maybeSingle()
      : Promise.resolve({ data: null }),
  ]);

  return { ...post, author, category };
}

export async function incrementView(postId: string) {
  const { data } = await supabase.from("posts").select("view_count").eq("id", postId).maybeSingle();
  if (data) {
    await supabase.from("posts").update({ view_count: (data.view_count ?? 0) + 1 }).eq("id", postId);
  }
}

export async function getCategories() {
  const { data } = await supabase.from("categories").select("id, name, slug").order("name");
  return data ?? [];
}
