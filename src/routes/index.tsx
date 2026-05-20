import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { listPosts } from "@/lib/posts";
import { BlogCard, BlogCardSkeleton } from "@/components/blog/BlogCard";
import { Button } from "@/components/ui/button";
import { ArrowRight, Sparkles } from "lucide-react";

export const Route = createFileRoute("/")({
  component: Home,
});

function Home() {
  const { data, isLoading } = useQuery({
    queryKey: ["home-posts"],
    queryFn: () => listPosts({ limit: 7 }),
  });

  const featured = data?.posts[0];
  const rest = data?.posts.slice(1, 7) ?? [];

  return (
    <div>
      <section className="border-b">
        <div className="container mx-auto max-w-6xl px-4 py-16 md:py-24 text-center">
          <div className="inline-flex items-center gap-2 rounded-full border bg-accent/50 px-3 py-1 text-xs font-medium text-accent-foreground mb-6">
            <Sparkles className="h-3 w-3" /> A clean space for writers
          </div>
          <h1 className="text-4xl md:text-6xl font-bold tracking-tight max-w-3xl mx-auto">
            Stories, ideas, and perspectives worth your time.
          </h1>
          <p className="mt-6 text-lg text-muted-foreground max-w-xl mx-auto">
            Join a growing community of writers and readers. Publish your voice or discover something new.
          </p>
          <div className="mt-8 flex gap-3 justify-center">
            <Button asChild size="lg"><Link to="/blogs">Start reading <ArrowRight className="h-4 w-4" /></Link></Button>
            <Button asChild size="lg" variant="outline"><Link to="/register">Start writing</Link></Button>
          </div>
        </div>
      </section>

      <section className="container mx-auto max-w-6xl px-4 py-12">
        <div className="flex items-end justify-between mb-8">
          <h2 className="text-2xl font-bold">Latest stories</h2>
          <Link to="/blogs" className="text-sm text-primary hover:underline">View all →</Link>
        </div>

        {isLoading ? (
          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
            {Array.from({ length: 6 }).map((_, i) => <BlogCardSkeleton key={i} />)}
          </div>
        ) : !data?.posts.length ? (
          <div className="text-center py-16 border rounded-xl">
            <p className="text-muted-foreground">No stories yet. Be the first to publish!</p>
            <Button asChild className="mt-4"><Link to="/register">Get started</Link></Button>
          </div>
        ) : (
          <>
            {featured && (
              <div className="mb-8">
                <BlogCard post={featured} />
              </div>
            )}
            <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
              {rest.map((p) => <BlogCard key={p.id} post={p} />)}
            </div>
          </>
        )}
      </section>
    </div>
  );
}
