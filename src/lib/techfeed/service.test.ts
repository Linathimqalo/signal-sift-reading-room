import { describe, expect, it } from "vitest";

import { mockArticles, mockIncidents } from "./mock-data";
import { filterArticles } from "./service";
import { categories, contentTypes, type Article } from "./types";

const sortTestArticles: Article[] = [
  {
    id: "older",
    title: "Older story",
    sourceId: "sample",
    sourceName: "Sample source",
    publishedAt: "2026-01-01T00:00:00Z",
    category: "Cloud",
    description: "An older sample story.",
    contentType: "News",
    originalUrl: "https://example.test/older",
  },
  {
    id: "newer",
    title: "Newer story",
    sourceId: "sample",
    sourceName: "Sample source",
    publishedAt: "2026-01-02T00:00:00Z",
    category: "Cloud",
    description: "A newer sample story.",
    contentType: "News",
    originalUrl: "https://example.test/newer",
  },
];

const allArticleFilters = {
  query: "",
  category: "all",
  sourceId: "all",
  contentType: "all",
  dateRange: "all",
  unreadOnly: false,
};

describe("TechFeed sample data", () => {
  it("includes each requested news category", () => {
    expect(categories).toEqual([
      "Cybersecurity",
      "Vulnerabilities",
      "Cloud",
      "Infrastructure",
      "Enterprise Technology",
      "DevOps & Engineering",
      "General Technology",
      "South African Technology",
    ]);
  });

  it("includes each requested article content type", () => {
    expect(contentTypes).toEqual([
      "News",
      "Official announcement",
      "Security advisory",
      "Community discussion",
    ]);
  });

  it("keeps provider incidents separate from the article feed", () => {
    expect(mockArticles.length).toBeGreaterThan(0);
    expect(mockIncidents.length).toBeGreaterThan(0);
    expect(mockArticles.every((article) => !("status" in article))).toBe(true);
    expect(mockIncidents.every((incident) => "history" in incident && "status" in incident)).toBe(
      true,
    );
  });
});

describe("article sort order", () => {
  it("puts the newest article first when newest is selected", () => {
    const articles = filterArticles(
      sortTestArticles,
      { ...allArticleFilters, sortOrder: "newest" },
      new Set(),
    );

    expect(articles.map((article) => article.id)).toEqual(["newer", "older"]);
  });

  it("puts the oldest article first when oldest is selected", () => {
    const articles = filterArticles(
      sortTestArticles,
      { ...allArticleFilters, sortOrder: "oldest" },
      new Set(),
    );

    expect(articles.map((article) => article.id)).toEqual(["older", "newer"]);
  });
});