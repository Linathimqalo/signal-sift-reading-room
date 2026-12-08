export const categories = [
  "Cybersecurity",
  "Vulnerabilities",
  "Cloud",
  "Infrastructure",
  "Enterprise Technology",
  "DevOps & Engineering",
  "General Technology",
  "South African Technology",
] as const;

export type Category = (typeof categories)[number];

export const contentTypes = [
  "News",
  "Official announcement",
  "Security advisory",
  "Community discussion",
] as const;

export type ContentType = (typeof contentTypes)[number];
export type FeedProtocol = "RSS" | "Atom" | "JSON";
export type IncidentStatus =
  | "Investigating"
  | "Identified"
  | "Monitoring"
  | "Resolved"
  | "Maintenance";

export interface Article {
  id: string;
  title: string;
  sourceId: string;
  sourceName: string;
  publishedAt: string;
  category: Category;
  description: string;
  contentType: ContentType;
  originalUrl: string;
}

export interface FeedSource {
  id: string;
  name: string;
  publisher: string;
  description: string;
  categories: Category[];
  protocol: FeedProtocol;
  feedUrl: string;
  curated: boolean;
  enabled: boolean;
  connectionStatus: "Sample catalog" | "Unverified";
}

export interface IncidentUpdate {
  at: string;
  status: IncidentStatus;
  message: string;
}

export interface ServiceIncident {
  id: string;
  provider: string;
  service: string;
  title: string;
  status: IncidentStatus;
  lastUpdated: string;
  history: IncidentUpdate[];
}

export interface FeedSettings {
  refreshIntervalMinutes: number;
  retention: "indefinite";
  density: "compact" | "comfortable";
  showDescriptions: boolean;
}

export type AppView =
  | "all"
  | "unread"
  | "bookmarks"
  | "overview"
  | "incidents"
  | "sources"
  | "settings";