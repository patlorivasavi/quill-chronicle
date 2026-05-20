import { createFileRoute, redirect } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/context/AuthContext";
import { Users, FileText, MessageCircle, Heart } from "lucide-react";

export const Route = createFileRoute("/_authenticated/admin")({
  beforeLoad: async () => {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) throw redirect({ to: "/login" });
  },
  component: AdminPage,
  head: () => ({ meta: [{ title: "Admin — Inkwell" }] }),
});

function AdminPage() {
  const { isAdmin, loading } = useAuth();

  const { data: stats } = useQuery({
    queryKey: ["admin-stats"],
    queryFn: async () => {
      const [u, p, c, l] = await Promise.all([
        supabase.from("profiles").select("id", { count: "exact", head: true }),
        supabase.from("posts").select("id", { count: "exact", head: true }),
        supabase.from("comments").select("id", { count: "exact", head: true }),
        supabase.from("post_likes").select("post_id", { count: "exact", head: true }),
      ]);
      return { users: u.count ?? 0, posts: p.count ?? 0, comments: c.count ?? 0, likes: l.count ?? 0 };
    },
    enabled: isAdmin,
  });

  if (loading) return <div className="container py-10">Loading...</div>;
  if (!isAdmin) return (
    <div className="container max-w-2xl mx-auto px-4 py-16 text-center">
      <h1 className="text-2xl font-bold">Admin only</h1>
      <p className="text-muted-foreground mt-2">You don't have permission to view this page.</p>
    </div>
  );

  const cards = [
    { label: "Users", icon: Users, value: stats?.users },
    { label: "Posts", icon: FileText, value: stats?.posts },
    { label: "Comments", icon: MessageCircle, value: stats?.comments },
    { label: "Likes", icon: Heart, value: stats?.likes },
  ];

  return (
    <div className="container max-w-6xl mx-auto px-4 py-10">
      <h1 className="text-3xl font-bold mb-8">Admin Dashboard</h1>
      <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {cards.map((c) => (
          <div key={c.label} className="border rounded-xl p-6 bg-card">
            <c.icon className="h-5 w-5 text-primary mb-3" />
            <div className="text-3xl font-bold">{c.value ?? "—"}</div>
            <div className="text-sm text-muted-foreground">{c.label}</div>
          </div>
        ))}
      </div>
      <p className="mt-8 text-sm text-muted-foreground">
        Admins can delete any post or comment directly from the post page.
      </p>
    </div>
  );
}
