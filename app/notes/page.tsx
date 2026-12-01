import type { Metadata } from "next";
// import Image from "next/image";
import Link from "next/link";
import { getPosts } from "@/lib/posts";
import { formatDateISO } from "@/lib/formatDates";

// this is the homepage

export const metadata: Metadata = {
  title: "notes",
};

export default async function Home() {
  const posts = await getPosts();

  return (
    <>
      <div className="div-title">
        <h1 className="title-away">notes</h1>
      </div>
      <section>
            <ul className="note-list">
              {posts.map(({ slug, title, standfirst, publishDate }) => (
                <li key={slug}>
                  <Link href={`/notes/${slug}`}>
                    {title}
                  </Link>
                  <time dateTime={publishDate}>{formatDateISO(publishDate)}</time>
                  <span className="note-standfirst">{standfirst}</span>
                </li>
              ))}
            </ul>
      </section>
    </>
  );
}
