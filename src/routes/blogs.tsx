import { createFileRoute } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { listPosts, getCategories, type SortMode } from "@/lib/posts";
import { BlogCard, BlogCardSkeleton } from "@/components/blog/BlogCard";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Search } from "lucide-react";

export const Route = createFileRoute("/blogs")({
  component: BlogsPage,
  head: () => ({ meta: [{ title: "Explore — Inkwell" }] }),
});

function BlogsPage() {
  const [search, setSearch] = useState("");
  const [activeCat, setActiveCat] = useState<string | undefined>();
  const [sort, setSort] = useState<SortMode>("latest");
  const [query, setQuery] = useState("");

  const { data: categories } = useQuery({ queryKey: ["categories"], queryFn: getCategories });
  const { data, isLoading } = useQuery({
    queryKey: ["posts", query, activeCat, sort],
    queryFn: () => listPosts({ search: query, categorySlug: activeCat, sort, limit: 24 }),
  });

  return (
    <div className="container mx-auto max-w-6xl px-4 py-10">
      <div className="mb-8">
        <h1 className="text-3xl font-bold">Explore stories</h1>
        <p className="text-muted-foreground mt-2">Discover what the community is writing about.</p>
      </div>

      <form onSubmit={(e) => { e.preventDefault(); setQuery(search); }} className="flex gap-2 mb-6">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search stories..."
            className="pl-9"
          />
        </div>
        <Button type="submit">Search</Button>
      </form>

      <div className="flex flex-wrap gap-2 mb-4">
        <Button size="sm" variant={!activeCat ? "default" : "outline"} onClick={() => setActiveCat(undefined)}>All</Button>
        {categories?.map((c) => (
          <Button key={c.id} size="sm" variant={activeCat === c.slug ? "default" : "outline"} onClick={() => setActiveCat(c.slug)}>
            {c.name}
          </Button>
        ))}
      </div>

      <div className="flex gap-2 mb-8 text-sm">
        {(["latest", "popular", "liked"] as SortMode[]).map((s) => (
          <button
            key={s}
            onClick={() => setSort(s)}
            className={`px-3 py-1 rounded-full border ${sort === s ? "bg-foreground text-background" : "hover:bg-accent"}`}
          >
            {s === "latest" ? "Latest" : s === "popular" ? "Most viewed" : "Most liked"}
          </button>
        ))}
      </div>

      {isLoading ? (
        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
          {Array.from({ length: 6 }).map((_, i) => <BlogCardSkeleton key={i} />)}
        </div>
      ) : !data?.posts.length ? (
        <div className="text-center py-16 border rounded-xl text-muted-foreground">
          No stories match your filters.
        </div>
      ) : (
        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
          {data.posts.map((p) => <BlogCard key={p.id} post={p} />)}
        </div>
      )}
    </div>
  );
}
