// Pure helpers for blog posts. They take plain data (not astro:content
// entries) so they can be unit tested without Astro.

export interface PostData {
  title: string;
  excerpt: string;
  date: Date;
  updatedAt?: Date;
  author: string;
  tags?: string[];
  draft: boolean;
}

export interface Post {
  id: string;
  data: PostData;
}

// Published posts, newest first. Drafts show up in `astro dev` only.
export function getPublishedPosts<T extends Post>(
  posts: T[],
  includeDrafts = false,
): T[] {
  return posts
    .filter((post) => includeDrafts || !post.data.draft)
    .sort((a, b) => b.data.date.getTime() - a.data.date.getTime());
}

export function formatPostDate(date: Date): string {
  return new Intl.DateTimeFormat("id-ID", {
    dateStyle: "long",
    timeZone: "Asia/Jakarta",
  }).format(date);
}

export function getPostUrl(post: Post, blogUrl: string): string {
  return `${blogUrl}/${post.id}`;
}
