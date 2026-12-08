import { describe, expect, it } from "vitest";

import { mockArticles, mockIncidents } from "./mock-data";
import { categories, contentTypes } from "./types";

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