import { getPosts } from "@/lib/posts";
import PostPager from "@/app/components/post-pager";

export default async function PostsLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const posts = await getPosts();

  return (
    <>
      <div className="post-body">{children}</div>
      <PostPager posts={posts.map(({ slug, title, publishDate }) => ({ slug, title, publishDate }))} />
    </>
  );
}
