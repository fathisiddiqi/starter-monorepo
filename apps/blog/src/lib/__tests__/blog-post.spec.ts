import { describe, expect, it } from "vitest";
import {
  formatPostDate,
  getPostUrl,
  getPublishedPosts,
  type Post,
} from "../blog-post";

const makePost = (id: string, data: Partial<Post["data"]> = {}): Post => ({
  id,
  data: {
    title: `Judul ${id}`,
    excerpt: `Ringkasan ${id}`,
    date: new Date("2026-11-24"),
    author: "starter",
    draft: false,
    ...data,
  },
});

describe("getPublishedPosts", () => {
  it("sorts posts newest first", () => {
    const posts = [
      makePost("lama", { date: new Date("2026-01-01") }),
      makePost("baru", { date: new Date("2026-11-01") }),
    ];

    expect(getPublishedPosts(posts).map((post) => post.id)).toEqual([
      "baru",
      "lama",
    ]);
  });

  it("leaves drafts out unless asked to include them", () => {
    const posts = [makePost("terbit"), makePost("draf", { draft: true })];

    expect(getPublishedPosts(posts).map((post) => post.id)).toEqual(["terbit"]);
    expect(getPublishedPosts(posts, true)).toHaveLength(2);
  });
});

describe("formatPostDate", () => {
  it("formats the date in Indonesian", () => {
    expect(formatPostDate(new Date("2026-11-24"))).toBe("24 November 2026");
  });
});

describe("getPostUrl", () => {
  it("joins the blog origin and the post id", () => {
    expect(
      getPostUrl(makePost("catatan-pertama"), "http://localhost:9002"),
    ).toBe("http://localhost:9002/catatan-pertama");
  });
});
