import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useState, useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/context/AuthContext";
import { getCategories } from "@/lib/posts";
import { useQuery } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from "@/components/ui/select";
import { slugify, estimateReadTime } from "@/lib/blog-utils";
import { toast } from "sonner";
import { ImagePlus } from "lucide-react";

export const Route = createFileRoute("/_authenticated/create")({
  component: CreatePage,
  head: () => ({ meta: [{ title: "Write a story — Inkwell" }] }),
});

function CreatePage() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const { data: categories } = useQuery({ queryKey: ["categories"], queryFn: getCategories });

  const [title, setTitle] = useState("");
  const [excerpt, setExcerpt] = useState("");
  const [content, setContent] = useState("");
  const [categoryId, setCategoryId] = useState<string>("");
  const [tags, setTags] = useState("");
  const [cover, setCover] = useState<string>("");
  const [uploading, setUploading] = useState(false);
  const [saving, setSaving] = useState(false);

  const onUpload = async (file: File) => {
    if (!user) return;
    setUploading(true);
    const path = `${user.id}/${Date.now()}-${file.name.replace(/[^a-zA-Z0-9.-]/g, "_")}`;
    const { error } = await supabase.storage.from("blog-media").upload(path, file);
    if (error) { toast.error(error.message); setUploading(false); return; }
    const { data } = supabase.storage.from("blog-media").getPublicUrl(path);
    setCover(data.publicUrl);
    setUploading(false);
  };

  const publish = async () => {
    if (!user || !title.trim() || !content.trim()) {
      toast.error("Title and content are required");
      return;
    }
    setSaving(true);
    const baseSlug = slugify(title);
    const slug = `${baseSlug}-${Math.random().toString(36).slice(2, 7)}`;
    const tagArr = tags.split(",").map((t) => t.trim()).filter(Boolean);
    const { data, error } = await supabase.from("posts").insert({
      author_id: user.id,
      title: title.trim(),
      slug,
      excerpt: excerpt.trim() || content.slice(0, 160),
      content,
      cover_url: cover || null,
      category_id: categoryId || null,
      tags: tagArr,
      read_time: estimateReadTime(content),
      published: true,
    }).select().single();
    setSaving(false);
    if (error) return toast.error(error.message);
    toast.success("Published!");
    navigate({ to: "/blogs/$slug", params: { slug: data.slug } });
  };

  return (
    <div className="container max-w-3xl mx-auto px-4 py-10">
      <h1 className="text-3xl font-bold mb-8">Write a story</h1>
      <div className="space-y-5">
        <div>
          <Label>Cover image</Label>
          {cover ? (
            <div className="relative mt-2">
              <img src={cover} className="w-full rounded-lg aspect-[16/9] object-cover" alt="" />
              <Button size="sm" variant="outline" className="mt-2" onClick={() => setCover("")}>Remove</Button>
            </div>
          ) : (
            <label className="mt-2 flex flex-col items-center justify-center aspect-[16/9] border-2 border-dashed rounded-lg cursor-pointer hover:bg-accent">
              <ImagePlus className="h-8 w-8 text-muted-foreground" />
              <span className="mt-2 text-sm text-muted-foreground">{uploading ? "Uploading..." : "Click to upload cover"}</span>
              <input type="file" accept="image/*" className="hidden" onChange={(e) => e.target.files?.[0] && onUpload(e.target.files[0])} />
            </label>
          )}
        </div>
        <div>
          <Label>Title</Label>
          <Input value={title} onChange={(e) => setTitle(e.target.value)} placeholder="An unforgettable headline..." className="text-xl h-12 mt-2" />
        </div>
        <div>
          <Label>Excerpt (optional)</Label>
          <Textarea value={excerpt} onChange={(e) => setExcerpt(e.target.value)} rows={2} placeholder="One-line summary..." />
        </div>
        <div className="grid sm:grid-cols-2 gap-4">
          <div>
            <Label>Category</Label>
            <Select value={categoryId} onValueChange={setCategoryId}>
              <SelectTrigger><SelectValue placeholder="Choose..." /></SelectTrigger>
              <SelectContent>
                {categories?.map((c) => <SelectItem key={c.id} value={c.id}>{c.name}</SelectItem>)}
              </SelectContent>
            </Select>
          </div>
          <div>
            <Label>Tags (comma-separated)</Label>
            <Input value={tags} onChange={(e) => setTags(e.target.value)} placeholder="react, design, writing" />
          </div>
        </div>
        <div>
          <Label>Content</Label>
          <Textarea value={content} onChange={(e) => setContent(e.target.value)} rows={18} placeholder="Tell your story..." className="font-serif text-base leading-relaxed" />
          <p className="text-xs text-muted-foreground mt-1">{estimateReadTime(content)} min read</p>
        </div>
        <Button onClick={publish} disabled={saving} size="lg" className="w-full">
          {saving ? "Publishing..." : "Publish"}
        </Button>
      </div>
    </div>
  );
}
