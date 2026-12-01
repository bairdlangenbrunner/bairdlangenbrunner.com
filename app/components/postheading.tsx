import React from "react";
import Link from "next/link";
import { formatDateNoWeekday } from "@/lib/formatDates";
import { PostMetadata } from "@/types";

const PostHeading = ({ metadata }: { metadata: PostMetadata }) => {
  return (
    <>
      <title>{`${metadata.title} - baird`}</title>
      <div className="post-back-row paragraph-widths mx-auto">
        <Link href="/notes" className="post-back">
          <span aria-hidden="true">←</span> all notes
        </Link>
      </div>
      <header className="post-heading paragraph-widths mx-auto">
        <h1 className="title-post">{metadata.title}</h1>
        <p className="post-standfirst">{metadata.standfirst}</p>
        <div className="post-meta">
          <time dateTime={metadata.publishDate}>
            {formatDateNoWeekday(metadata.publishDate)}
          </time>
          <span>{metadata.author}</span>
        </div>
      </header>
    </>
  );
};

export default PostHeading;
