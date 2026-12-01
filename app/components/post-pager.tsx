"use client";

import { useEffect } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { formatDateNoWeekday } from "@/lib/formatDates";

type PagerPost = { slug: string; title: string; publishDate: string };

export default function PostPager({ posts }: { posts: PagerPost[] }) {
  const pathname = usePathname();

  // the pager lives in a layout shared by every post, so Next can leave the scroll position alone; snap to the top on each new post
  useEffect(() => {
    window.scrollTo({ top: 0, left: 0, behavior: "instant" });
  }, [pathname]);
  const index = posts.findIndex((post) => pathname === `/notes/${post.slug}`);

  if (index === -1) return null;

  // posts are sorted newest first
  const newer = posts[index - 1];
  const older = posts[index + 1];

  return (
    <nav className="post-pager paragraph-widths mx-auto" aria-label="More notes">
      {older ? (
        <Link href={`/notes/${older.slug}`} className="post-pager-card">
          <span className="post-pager-key"><span aria-hidden="true">←</span> older</span>
          <span className="post-pager-title">{older.title}</span>
          <time className="post-pager-date" dateTime={older.publishDate}>
            {formatDateNoWeekday(older.publishDate)}
          </time>
        </Link>
      ) : (
        <span />
      )}
      {newer ? (
        <Link
          href={`/notes/${newer.slug}`}
          className="post-pager-card post-pager-next"
        >
          <span className="post-pager-key">newer <span aria-hidden="true">→</span></span>
          <span className="post-pager-title">{newer.title}</span>
          <time className="post-pager-date" dateTime={newer.publishDate}>
            {formatDateNoWeekday(newer.publishDate)}
          </time>
        </Link>
      ) : (
        <span />
      )}
    </nav>
  );
}
