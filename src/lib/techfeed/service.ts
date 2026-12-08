import { mockArticles, mockIncidents, mockSources } from "./mock-data";
import type { Article, FeedSource, ServiceIncident } from "./types";

export interface TechFeedApi {
  getArticles(): Promise<Article[]>;
  getSources(): Promise<FeedSource[]>;
  getIncidents(): Promise<ServiceIncident[]>;
}

// Keep view code dependent on this interface, not on the sample dataset.
export const techFeedApi: TechFeedApi = {
  async getArticles() {
    return mockArticles;
  },
  async getSources() {
    return mockSources;
  },
  async getIncidents() {
    return mockIncidents;
  },
};

export interface ArticleFilters {
  query: string;
  category: string;
  sourceId: string;
  contentType: string;
  dateRange: string;
  unreadOnly: boolean;
  sortOrder: "newest" | "oldest";
}

export function filterArticles(
  articles: Article[],
  filters: ArticleFilters,
  readIds: ReadonlySet<string>,
): Article[] {
  const query = filters.query.trim().toLowerCase();
  const now = Date.now();
  const rangeMs =
    filters.dateRange === "24h"
      ? 24 * 60 * 60 * 1000
      : filters.dateRange === "7d"
        ? 7 * 24 * 60 * 60 * 1000
        : filters.dateRange === "30d"
          ? 30 * 24 * 60 * 60 * 1000
          : null;

  return articles
    .filter((article) => {
      const matchesQuery =
        !query ||
        `${article.title} ${article.description} ${article.sourceName} ${article.category}`
          .toLowerCase()
          .includes(query);
      const matchesCategory = filters.category === "all" || article.category === filters.category;
      const matchesSource = filters.sourceId === "all" || article.sourceId === filters.sourceId;
      const matchesType =
        filters.contentType === "all" || article.contentType === filters.contentType;
      const matchesUnread = !filters.unreadOnly || !readIds.has(article.id);
      const matchesDate =
        rangeMs === null || now - new Date(article.publishedAt).getTime() <= rangeMs;

      return (
        matchesQuery &&
        matchesCategory &&
        matchesSource &&
        matchesType &&
        matchesUnread &&
        matchesDate
      );
    })
    .sort((a, b) => {
      const difference = new Date(b.publishedAt).getTime() - new Date(a.publishedAt).getTime();
      return filters.sortOrder === "newest" ? difference : -difference;
    });
}