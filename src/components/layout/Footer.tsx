import { Link } from "@tanstack/react-router";
import { BookOpen } from "lucide-react";

export function Footer() {
  return (
    <footer className="border-t mt-20">
      <div className="container mx-auto max-w-6xl px-4 py-10 flex flex-col md:flex-row gap-4 items-center justify-between text-sm text-muted-foreground">
        <Link to="/" className="flex items-center gap-2">
          <BookOpen className="h-4 w-4 text-primary" />
          <span className="font-medium text-foreground">Inkwell</span>
        </Link>
        <p>© {new Date().getFullYear()} Inkwell. Stories worth reading.</p>
        <div className="flex gap-5">
          <Link to="/blogs" className="hover:text-foreground">Explore</Link>
          <Link to="/login" className="hover:text-foreground">Sign in</Link>
        </div>
      </div>
    </footer>
  );
}
