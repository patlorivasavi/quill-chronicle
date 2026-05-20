import { Link } from "@tanstack/react-router";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Clock, Heart, MessageCircle } from "lucide-react";
import { formatDate, initialsOf } from "@/lib/blog-utils";

export type BlogCardData = {
  id: string;
  slug: string;
  title: string;
  excerpt: string | null;
  cover_url: string | null;
  read_time: number;
  created_at: string;
  tags: string[] | null;
  author: { username: string; full_name: string | null; avatar_url: string | null } | null;
  category?: { name: string; slug: string } | null;
  like_count?: number;
  comment_count?: number;
};

export function BlogCard({ post }: { post: BlogCardData }) {
  return (
    <article className="group">
      <Link
        to="/blogs/$slug"
        params={{ slug: post.slug }}
        className="block rounded-xl overflow-hidden border bg-card hover:shadow-md transition-shadow"
      >
        {post.cover_url ? (
          <div className="aspect-[16/9] overflow-hidden bg-muted">
            <img
              src={post.cover_url}
              alt={post.title}
              loading="lazy"
              className="h-full w-full object-cover group-hover:scale-105 transition-transform duration-500"
            />
          </div>
        ) : (
          <div className="aspect-[16/9] bg-gradient-to-br from-accent to-secondary" />
        )}
        <div className="p-5">
          {post.category && (
            <Badge variant="secondary" className="mb-3 font-normal">{post.category.name}</Badge>
          )}
          <h3 className="font-semibold text-lg leading-snug line-clamp-2 group-hover:text-primary transition-colors">
            {post.title}
          </h3>
          {post.excerpt && (
            <p className="mt-2 text-sm text-muted-foreground line-clamp-2">{post.excerpt}</p>
          )}
          <div className="mt-4 flex items-center justify-between text-xs text-muted-foreground">
            <div className="flex items-center gap-2 min-w-0">
              <Avatar className="h-6 w-6">
                <AvatarImage src={post.author?.avatar_url ?? undefined} />
                <AvatarFallback className="text-[10px]">
                  {initialsOf(post.author?.full_name ?? post.author?.username)}
                </AvatarFallback>
              </Avatar>
              <span className="truncate">{post.author?.full_name ?? post.author?.username ?? "Unknown"}</span>
              <span>·</span>
              <span className="whitespace-nowrap">{formatDate(post.created_at)}</span>
            </div>
            <div className="flex items-center gap-3 shrink-0">
              <span className="flex items-center gap-1"><Clock className="h-3 w-3" />{post.read_time}m</span>
              {typeof post.like_count === "number" && (
                <span className="flex items-center gap-1"><Heart className="h-3 w-3" />{post.like_count}</span>
              )}
              {typeof post.comment_count === "number" && (
                <span className="flex items-center gap-1"><MessageCircle className="h-3 w-3" />{post.comment_count}</span>
              )}
            </div>
          </div>
        </div>
      </Link>
    </article>
  );
}

export function BlogCardSkeleton() {
  return (
    <div className="rounded-xl overflow-hidden border bg-card">
      <div className="aspect-[16/9] bg-muted animate-pulse" />
      <div className="p-5 space-y-3">
        <div className="h-4 bg-muted rounded animate-pulse w-1/3" />
        <div className="h-5 bg-muted rounded animate-pulse w-5/6" />
        <div className="h-4 bg-muted rounded animate-pulse w-full" />
        <div className="h-4 bg-muted rounded animate-pulse w-2/3" />
      </div>
    </div>
  );
}
