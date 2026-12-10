import {
  Activity,
  ArrowDown,
  ArrowUp,
  ArrowUpDown,
  Bookmark,
  Check,
  CheckCheck,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  CircleHelp,
  Cloud,
  ExternalLink,
  Eye,
  EyeOff,
  FilePlus2,
  FilterX,
  Globe2,
  LayoutDashboard,
  ListFilter,
  LockKeyhole,
  Newspaper,
  Pencil,
  Plus,
  Rss,
  Search,
  Settings2,
  ShieldAlert,
  Trash2,
  Wrench,
  X,
  type LucideIcon,
} from "lucide-react";
import { useEffect, useMemo, useState, type FormEvent } from "react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { filterArticles, techFeedApi } from "@/lib/techfeed/service";
import {
  categories,
  contentTypes,
  type AppView,
  type Article,
  type FeedProtocol,
  type FeedSettings,
  type FeedSource,
  type IncidentStatus,
  type ServiceIncident,
} from "@/lib/techfeed/types";

const PAGE_SIZE = 8;
const STORAGE_KEY = "techfeed-state-v1";

const navigation: { id: AppView; label: string; icon: LucideIcon; group: "feed" | "system" }[] = [
  { id: "all", label: "All News", icon: Newspaper, group: "feed" },
  { id: "unread", label: "Unread", icon: Eye, group: "feed" },
  { id: "bookmarks", label: "Bookmarks", icon: Bookmark, group: "feed" },
  { id: "overview", label: "Overview", icon: LayoutDashboard, group: "system" },
  { id: "incidents", label: "Service Incidents", icon: Activity, group: "system" },
  { id: "sources", label: "Sources", icon: Rss, group: "system" },
  { id: "settings", label: "Settings", icon: Settings2, group: "system" },
];

const viewTitles: Record<AppView, string> = {
  all: "All News",
  unread: "Unread",
  bookmarks: "Bookmarks",
  overview: "Overview",
  incidents: "Service Incidents",
  sources: "Sources",
  settings: "Settings",
};

const defaultSettings: FeedSettings = {
  refreshIntervalMinutes: 15,
  retention: "indefinite",
  density: "compact",
  showDescriptions: true,
};

type FeedFilters = {
  query: string;
  category: string;
  sourceId: string;
  contentType: string;
  dateRange: string;
  unreadOnly: boolean;
  sortOrder: "newest" | "oldest";
};

const emptyFilters: FeedFilters = {
  query: "",
  category: "all",
  sourceId: "all",
  contentType: "all",
  dateRange: "all",
  unreadOnly: false,
  sortOrder: "newest",
};

function formatTimestamp(value: string) {
  return new Intl.DateTimeFormat("en-GB", {
    month: "short",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    timeZone: "UTC",
    hour12: false,
  }).format(new Date(value));
}

function formatHistoryTimestamp(value: string) {
  return new Intl.DateTimeFormat("en-GB", {
    month: "short",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    timeZone: "UTC",
    hour12: false,
  }).format(new Date(value));
}

function isCustomSource(value: unknown): value is FeedSource {
  if (typeof value !== "object" || value === null) return false;
  const source = value as Partial<FeedSource>;
  return (
    source.curated === false &&
    typeof source.id === "string" &&
    typeof source.name === "string" &&
    typeof source.publisher === "string" &&
    typeof source.description === "string" &&
    typeof source.feedUrl === "string" &&
    Array.isArray(source.categories) &&
    ["RSS", "Atom", "JSON"].includes(String(source.protocol))
  );
}

function statusColor(status: IncidentStatus) {
  if (status === "Resolved") return "border-positive/30 bg-positive/10 text-positive";
  if (status === "Investigating") return "border-destructive/30 bg-destructive/10 text-destructive";
  if (status === "Identified") return "border-warning/30 bg-warning/10 text-warning";
  if (status === "Monitoring") return "border-info/30 bg-info/10 text-info";
  return "border-accent/30 bg-accent/10 text-accent";
}

interface FilterSelectProps {
  label: string;
  value: string;
  onValueChange: (value: string) => void;
  options: { value: string; label: string }[];
}

function FilterSelect({ label, value, onValueChange, options }: FilterSelectProps) {
  return (
    <Select value={value} onValueChange={onValueChange}>
      <SelectTrigger aria-label={label} className="h-8 min-w-0 bg-muted/40 px-2.5 text-xs">
        <SelectValue />
      </SelectTrigger>
      <SelectContent>
        {options.map((option) => (
          <SelectItem key={option.value} value={option.value}>
            {option.label}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}

interface ArticleRowProps {
  article: Article;
  isRead: boolean;
  isBookmarked: boolean;
  showDescription: boolean;
  density: FeedSettings["density"];
  onToggleRead: (id: string) => void;
  onToggleBookmark: (id: string) => void;
}

function ArticleRow({
  article,
  isRead,
  isBookmarked,
  showDescription,
  density,
  onToggleRead,
  onToggleBookmark,
}: ArticleRowProps) {
  return (
    <article className={`article-row ${density === "comfortable" ? "article-row-roomy" : ""}`}>
      <div className="flex min-w-0 flex-1 items-start gap-3">
        <span
          aria-label={isRead ? "Read" : "Unread"}
          title={isRead ? "Read" : "Unread"}
          className={`mt-1.5 h-2 w-2 shrink-0 rounded-full ${isRead ? "bg-muted-foreground/30" : "bg-primary"}`}
        />
        <div className="min-w-0 flex-1">
          <div className="mb-1.5 flex flex-wrap items-center gap-x-2 gap-y-1 text-[11px] leading-4 text-muted-foreground">
            <span className="font-semibold text-foreground/85">{article.sourceName}</span>
            <span aria-hidden="true">·</span>
            <time dateTime={article.publishedAt}>{formatTimestamp(article.publishedAt)} UTC</time>
            <span className="hidden sm:inline" aria-hidden="true">
              ·
            </span>
            <span className="inline-flex items-center gap-1 text-mono text-[10px] uppercase">
              {article.contentType === "Security advisory" && (
                <ShieldAlert className="h-3 w-3 text-warning" />
              )}
              {article.contentType}
            </span>
          </div>
          <a
            href={article.originalUrl}
            target="_blank"
            rel="noreferrer"
            onClick={() => onToggleRead(article.id)}
            className="group/title inline-flex max-w-full items-start gap-1.5 text-[14px] font-semibold leading-5 text-foreground hover:text-primary focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"
          >
            <span>{article.title}</span>
            <ExternalLink className="mt-1 h-3 w-3 shrink-0 text-muted-foreground opacity-60 transition-opacity group-hover/title:opacity-100" />
          </a>
          {showDescription && (
            <p className="mt-1.5 max-w-4xl text-xs leading-[1.65] text-muted-foreground">
              {article.description}
            </p>
          )}
          <div className="mt-2 flex flex-wrap items-center gap-2">
            <Badge variant="outline" className="h-5 rounded-sm px-1.5 text-[10px] font-medium">
              {article.category}
            </Badge>
            <Badge
              variant="outline"
              className={`h-5 rounded-sm px-1.5 text-[10px] font-medium ${isRead ? "text-muted-foreground" : "border-primary/30 bg-primary/5 text-primary"}`}
            >
              {isRead ? "Read" : "Unread"}
            </Badge>
            {isBookmarked && (
              <span className="inline-flex items-center gap-1 text-[10px] text-accent">
                <Bookmark className="h-3 w-3 fill-current" /> Saved
              </span>
            )}
          </div>
        </div>
      </div>
      <div className="ml-1 flex shrink-0 items-center gap-0.5">
        <Button
          variant="ghost"
          size="icon"
          aria-label={isRead ? "Mark as unread" : "Mark as read"}
          title={isRead ? "Mark as unread" : "Mark as read"}
          className="h-8 w-8 text-muted-foreground hover:text-foreground"
          onClick={() => onToggleRead(article.id)}
        >
          {isRead ? <EyeOff /> : <Check />}
        </Button>
        <Button
          variant="ghost"
          size="icon"
          aria-label={isBookmarked ? "Remove bookmark" : "Bookmark article"}
          title={isBookmarked ? "Remove bookmark" : "Bookmark article"}
          className={`h-8 w-8 ${isBookmarked ? "text-accent" : "text-muted-foreground hover:text-foreground"}`}
          onClick={() => onToggleBookmark(article.id)}
        >
          <Bookmark className={isBookmarked ? "fill-current" : ""} />
        </Button>
      </div>
    </article>
  );
}

function StatBlock({ label, value, detail }: { label: string; value: string; detail: string }) {
  return (
    <div className="border-l-2 border-primary/70 pl-3">
      <p className="text-[10px] font-semibold uppercase text-muted-foreground">{label}</p>
      <p className="mt-1 font-mono text-2xl font-semibold leading-none text-foreground">{value}</p>
      <p className="mt-1.5 text-[11px] text-muted-foreground">{detail}</p>
    </div>
  );
}

function IncidentRow({
  incident,
  expanded,
  onToggle,
}: {
  incident: ServiceIncident;
  expanded: boolean;
  onToggle: () => void;
}) {
  return (
    <section className="border-b border-border/70 py-4 last:border-b-0">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <div className="mb-2 flex flex-wrap items-center gap-2">
            <span className="font-mono text-[10px] font-semibold uppercase text-muted-foreground">
              {incident.provider}
            </span>
            <span aria-hidden="true" className="text-muted-foreground">
              /
            </span>
            <span className="text-xs text-muted-foreground">{incident.service}</span>
          </div>
          <h3 className="text-sm font-semibold leading-5 text-foreground">{incident.title}</h3>
          <p className="mt-1.5 text-[11px] text-muted-foreground">
            Updated {formatTimestamp(incident.lastUpdated)} UTC
          </p>
        </div>
        <Badge
          variant="outline"
          className={`h-6 shrink-0 rounded-sm px-2 text-[10px] font-semibold ${statusColor(incident.status)}`}
        >
          {incident.status}
        </Badge>
      </div>
      <Button
        variant="ghost"
        size="sm"
        className="mt-2 h-7 gap-1.5 px-2 text-[11px] text-muted-foreground"
        aria-expanded={expanded}
        onClick={onToggle}
      >
        Incident history
        <ChevronDown className={`h-3.5 w-3.5 transition-transform ${expanded ? "rotate-180" : ""}`} />
      </Button>
      {expanded && (
        <ol className="ml-2 mt-2 space-y-3 border-l border-border pl-4">
          {[...incident.history].reverse().map((entry, index) => (
            <li key={`${incident.id}-${entry.at}-${index}`} className="relative">
              <span className="absolute -left-[21px] top-1 h-2 w-2 rounded-full border border-border bg-background" />
              <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
                <span className={`font-mono text-[10px] font-semibold ${statusColor(entry.status).split(" ").at(-1)}`}>
                  {entry.status}
                </span>
                <time dateTime={entry.at} className="text-[10px] text-muted-foreground">
                  {formatHistoryTimestamp(entry.at)} UTC
                </time>
              </div>
              <p className="mt-1 text-xs leading-5 text-muted-foreground">{entry.message}</p>
            </li>
          ))}
        </ol>
      )}
    </section>
  );
}

function DirectorySourceRow({
  source,
  onToggle,
}: {
  source: FeedSource;
  onToggle: () => void;
}) {
  return (
    <div className="flex flex-wrap items-start justify-between gap-3 border-b border-border/70 py-4 last:border-b-0">
      <div className="flex min-w-0 flex-1 gap-3">
        <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center border border-border bg-muted/40 text-muted-foreground">
          <Rss className="h-4 w-4" />
        </span>
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
            <h3 className="text-sm font-semibold text-foreground">{source.name}</h3>
            <Badge variant="outline" className="h-5 rounded-sm px-1.5 text-[9px]">
              {source.protocol}
            </Badge>
          </div>
          <p className="mt-1 text-[11px] text-muted-foreground">{source.publisher}</p>
          <p className="mt-1.5 max-w-2xl text-xs leading-5 text-muted-foreground">
            {source.description}
          </p>
          <div className="mt-2 flex flex-wrap gap-1.5">
            {source.categories.map((category) => (
              <Badge key={category} variant="outline" className="h-5 rounded-sm px-1.5 text-[9px]">
                {category}
              </Badge>
            ))}
          </div>
          <p className="mt-2 font-mono text-[9px] uppercase text-muted-foreground">
            {source.connectionStatus} · not connected
          </p>
        </div>
      </div>
      <div className="flex items-center gap-2">
        <span className="text-[10px] text-muted-foreground">{source.enabled ? "Enabled" : "Paused"}</span>
        <Switch
          checked={source.enabled}
          onCheckedChange={onToggle}
          aria-label={`${source.enabled ? "Disable" : "Enable"} ${source.name}`}
        />
      </div>
    </div>
  );
}

function isSupportedFeedUrl(value: string) {
  try {
    const url = new URL(value);
    return url.protocol === "https:" || url.protocol === "http:";
  } catch {
    return false;
  }
}

function AddSourceForm({ onAdd }: { onAdd: (source: FeedSource) => void }) {
  const [name, setName] = useState("");
  const [feedUrl, setFeedUrl] = useState("");
  const [protocol, setProtocol] = useState<FeedProtocol>("RSS");
  const [error, setError] = useState("");

  function submitSource(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!name.trim()) {
      setError("Enter a source name.");
      return;
    }
    if (!isSupportedFeedUrl(feedUrl.trim())) {
      setError("Enter a valid HTTP or HTTPS feed address.");
      return;
    }

    onAdd({
      id: `custom-${Date.now()}`,
      name: name.trim(),
      publisher: name.trim(),
      description: "Custom feed added locally. Its contents have not been checked.",
      categories: ["General Technology"],
      protocol,
      feedUrl: feedUrl.trim(),
      curated: false,
      enabled: true,
      connectionStatus: "Unverified",
    });
    setName("");
    setFeedUrl("");
    setError("");
  }

  return (
    <form onSubmit={submitSource} className="border-t border-border/70 py-4">
      <div className="grid gap-3 md:grid-cols-[minmax(0,1fr)_minmax(0,1.5fr)_120px_auto]">
        <Input
          value={name}
          onChange={(event) => setName(event.target.value)}
          aria-label="Source name"
          placeholder="Source name"
          className="h-9 text-xs"
        />
        <Input
          value={feedUrl}
          onChange={(event) => setFeedUrl(event.target.value)}
          aria-label="Feed address"
          placeholder="https://example.org/feed.xml"
          inputMode="url"
          className="h-9 text-xs"
        />
        <FilterSelect
          label="Feed format"
          value={protocol}
          onValueChange={(value) => setProtocol(value as FeedProtocol)}
          options={[
            { value: "RSS", label: "RSS" },
            { value: "Atom", label: "Atom" },
            { value: "JSON", label: "JSON Feed" },
          ]}
        />
        <Button type="submit" size="sm" className="h-9">
          <Plus className="h-3.5 w-3.5" /> Add source
        </Button>
      </div>
      {error ? (
        <p role="alert" className="mt-2 text-xs text-destructive">
          {error}
        </p>
      ) : (
        <p className="mt-2 text-[10px] leading-4 text-muted-foreground">
          The address is saved in this browser only; no connection test or feed fetch is performed.
        </p>
      )}
    </form>
  );
}

function CustomSourceRow({
  source,
  onToggle,
  onUpdate,
  onRemove,
}: {
  source: FeedSource;
  onToggle: () => void;
  onUpdate: (name: string, url: string, protocol: FeedProtocol) => boolean;
  onRemove: () => void;
}) {
  const [editing, setEditing] = useState(false);
  const [name, setName] = useState(source.name);
  const [feedUrl, setFeedUrl] = useState(source.feedUrl);
  const [protocol, setProtocol] = useState(source.protocol);
  const [error, setError] = useState("");

  function save() {
    if (!name.trim() || !isSupportedFeedUrl(feedUrl.trim())) {
      setError("Add a name and a valid HTTP or HTTPS feed address.");
      return;
    }
    if (onUpdate(name.trim(), feedUrl.trim(), protocol)) setEditing(false);
    else setError("This source could not be saved.");
  }

  return (
    <div className="border-b border-border/70 py-4 last:border-b-0">
      {editing ? (
        <div className="grid gap-2 md:grid-cols-[minmax(0,1fr)_minmax(0,1.5fr)_120px_auto_auto]">
          <Input
            value={name}
            onChange={(event) => setName(event.target.value)}
            aria-label={`Edit ${source.name} name`}
            className="h-8 text-xs"
          />
          <Input
            value={feedUrl}
            onChange={(event) => setFeedUrl(event.target.value)}
            aria-label={`Edit ${source.name} address`}
            className="h-8 text-xs"
          />
          <FilterSelect
            label="Feed format"
            value={protocol}
            onValueChange={(value) => setProtocol(value as FeedProtocol)}
            options={[
              { value: "RSS", label: "RSS" },
              { value: "Atom", label: "Atom" },
              { value: "JSON", label: "JSON Feed" },
            ]}
          />
          <Button size="sm" className="h-8" onClick={save}>
            Save
          </Button>
          <Button variant="ghost" size="icon" aria-label="Cancel edit" onClick={() => setEditing(false)}>
            <X />
          </Button>
          {error && <p role="alert" className="text-xs text-destructive md:col-span-5">{error}</p>}
        </div>
      ) : (
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2">
              <h3 className="text-sm font-semibold text-foreground">{source.name}</h3>
              <Badge variant="outline" className="h-5 rounded-sm px-1.5 text-[9px]">
                {source.protocol}
              </Badge>
              <Badge variant="outline" className="h-5 rounded-sm border-warning/30 px-1.5 text-[9px] text-warning">
                Not connected
              </Badge>
            </div>
            <p className="mt-1 break-all font-mono text-[10px] text-muted-foreground">{source.feedUrl}</p>
          </div>
          <div className="flex items-center gap-1">
            <Switch checked={source.enabled} onCheckedChange={onToggle} aria-label={`${source.enabled ? "Disable" : "Enable"} ${source.name}`} />
            <Button
              variant="ghost"
              size="icon"
              aria-label={`Edit ${source.name}`}
              title="Edit source"
              className="h-8 w-8 text-muted-foreground"
              onClick={() => setEditing(true)}
            >
              <Pencil />
            </Button>
            <Button
              variant="ghost"
              size="icon"
              aria-label={`Remove ${source.name}`}
              title="Remove source"
              className="h-8 w-8 text-muted-foreground hover:text-destructive"
              onClick={onRemove}
            >
              <Trash2 />
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}

export function TechFeedApp() {
  const [view, setView] = useState<AppView>("all");
  const [articles, setArticles] = useState<Article[]>([]);
  const [sources, setSources] = useState<FeedSource[]>([]);
  const [incidents, setIncidents] = useState<ServiceIncident[]>([]);
  const [readIds, setReadIds] = useState<string[]>([]);
  const [bookmarkedIds, setBookmarkedIds] = useState<string[]>([]);
  const [settings, setSettings] = useState<FeedSettings>(defaultSettings);
  const [storageLoaded, setStorageLoaded] = useState(false);
  const [filters, setFilters] = useState<FeedFilters>(emptyFilters);
  const [page, setPage] = useState(0);
  const [incidentExpandedId, setIncidentExpandedId] = useState("");
  const [sourceCategory, setSourceCategory] = useState("all");
  const [sourceSearch, setSourceSearch] = useState("");
  const [showAddSource, setShowAddSource] = useState(false);

  useEffect(() => {
    let active = true;
    void Promise.all([
      techFeedApi.getArticles(),
      techFeedApi.getSources(),
      techFeedApi.getIncidents(),
    ]).then(([nextArticles, nextSources, nextIncidents]) => {
      if (!active) return;
      setArticles(nextArticles);
      setSources((current) => [...nextSources, ...current.filter((source) => !source.curated)]);
      setIncidents(nextIncidents);
    });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    try {
      const saved = window.localStorage.getItem(STORAGE_KEY);
      const parsed = saved ? (JSON.parse(saved) as Record<string, unknown>) : {};
      const savedReadIds = parsed["readIds"];
      if (Array.isArray(savedReadIds)) {
        setReadIds(savedReadIds.filter((value): value is string => typeof value === "string"));
      }
      const savedBookmarkedIds = parsed["bookmarkedIds"];
      if (Array.isArray(savedBookmarkedIds)) {
        setBookmarkedIds(
          savedBookmarkedIds.filter((value): value is string => typeof value === "string"),
        );
      }
      const savedCustomSources = parsed["customSources"];
      if (Array.isArray(savedCustomSources)) {
        setSources((current) => [
          ...current.filter((source) => source.curated),
          ...savedCustomSources.filter(isCustomSource),
        ]);
      }
      const savedSettings = parsed["settings"];
      if (typeof savedSettings === "object" && savedSettings !== null) {
        const storedSettings = savedSettings as Partial<FeedSettings>;
        setSettings({
          refreshIntervalMinutes:
            typeof storedSettings.refreshIntervalMinutes === "number" &&
            [5, 15, 30, 60].includes(storedSettings.refreshIntervalMinutes)
              ? storedSettings.refreshIntervalMinutes
              : defaultSettings.refreshIntervalMinutes,
          retention: "indefinite",
          density: storedSettings.density === "comfortable" ? "comfortable" : "compact",
          showDescriptions: storedSettings.showDescriptions !== false,
        });
      }
    } catch {
      // An unavailable or malformed local save should not prevent the sample feed from opening.
    } finally {
      setStorageLoaded(true);
    }
  }, []);

  useEffect(() => {
    if (!storageLoaded) return;
    try {
      window.localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify({
          readIds,
          bookmarkedIds,
          customSources: sources.filter((source) => !source.curated),
          settings,
        }),
      );
    } catch {
      // Browser storage can be disabled; the current session remains usable.
    }
  }, [bookmarkedIds, readIds, settings, sources, storageLoaded]);

  const readSet = useMemo(() => new Set(readIds), [readIds]);
  const bookmarkSet = useMemo(() => new Set(bookmarkedIds), [bookmarkedIds]);
  const enabledSources = useMemo(() => sources.filter((source) => source.enabled), [sources]);
  const enabledSourceIds = useMemo(
    () => new Set(enabledSources.map((source) => source.id)),
    [enabledSources],
  );
  const activeFeedArticles = useMemo(
    () => articles.filter((article) => enabledSourceIds.has(article.sourceId)),
    [articles, enabledSourceIds],
  );

  const viewArticles = useMemo(() => {
    if (view === "unread") return activeFeedArticles.filter((article) => !readSet.has(article.id));
    if (view === "bookmarks")
      return activeFeedArticles.filter((article) => bookmarkSet.has(article.id));
    return activeFeedArticles;
  }, [activeFeedArticles, bookmarkSet, readSet, view]);

  const filteredArticles = useMemo(
    () => filterArticles(viewArticles, filters, readSet),
    [filters, readSet, viewArticles],
  );
  const totalPages = Math.max(1, Math.ceil(filteredArticles.length / PAGE_SIZE));
  const currentPage = Math.min(page, totalPages - 1);
  const visibleArticles = filteredArticles.slice(
    currentPage * PAGE_SIZE,
    currentPage * PAGE_SIZE + PAGE_SIZE,
  );
  const visibleCuratedSources = useMemo(() => {
    const query = sourceSearch.trim().toLowerCase();
    return sources.filter((source) => {
      if (!source.curated) return false;
      const matchesCategory = sourceCategory === "all" || source.categories.includes(sourceCategory as (typeof categories)[number]);
      const matchesSearch =
        !query ||
        `${source.name} ${source.publisher} ${source.description}`.toLowerCase().includes(query);
      return matchesCategory && matchesSearch;
    });
  }, [sourceCategory, sourceSearch, sources]);

  const dayAgo = Date.now() - 24 * 60 * 60 * 1000;
  const newArticleCount = activeFeedArticles.filter(
    (article) => new Date(article.publishedAt).getTime() >= dayAgo,
  ).length;
  const unreadCount = activeFeedArticles.filter((article) => !readSet.has(article.id)).length;
  const openIncidents = incidents.filter((incident) => incident.status !== "Resolved");
  const securityAdvisories = activeFeedArticles.filter(
    (article) => article.contentType === "Security advisory",
  );

  function updateFilter<Key extends keyof typeof emptyFilters>(
    key: Key,
    value: FeedFilters[Key],
  ) {
    setFilters((current) => ({ ...current, [key]: value }));
    setPage(0);
  }

  function resetFilters() {
    setFilters(emptyFilters);
    setPage(0);
  }

  function toggleRead(id: string) {
    setReadIds((current) =>
      current.includes(id) ? current.filter((value) => value !== id) : [...current, id],
    );
  }

  function toggleBookmark(id: string) {
    setBookmarkedIds((current) =>
      current.includes(id) ? current.filter((value) => value !== id) : [...current, id],
    );
  }

  function toggleSource(id: string) {
    setSources((current) =>
      current.map((source) =>
        source.id === id ? { ...source, enabled: !source.enabled } : source,
      ),
    );
  }

  function addCustomSource(source: FeedSource) {
    setSources((current) => [...current, source]);
    setShowAddSource(false);
  }

  function updateCustomSource(
    sourceId: string,
    name: string,
    feedUrl: string,
    protocol: FeedProtocol,
  ) {
    setSources((current) =>
      current.map((source) =>
        source.id === sourceId
          ? { ...source, name, publisher: name, feedUrl, protocol, connectionStatus: "Unverified" }
          : source,
      ),
    );
    return true;
  }

  function removeCustomSource(sourceId: string) {
    setSources((current) => current.filter((source) => source.id !== sourceId));
  }

  function setSetting<Key extends keyof FeedSettings>(key: Key, value: FeedSettings[Key]) {
    setSettings((current) => ({ ...current, [key]: value }));
  }

  function markAllRead() {
    setReadIds((current) => [...new Set([...current, ...activeFeedArticles.map((article) => article.id)])]);
  }

  const selectedNavigation = navigation.find((item) => item.id === view);
  const selectedIcon = selectedNavigation?.icon ?? Newspaper;
  const SelectedIcon = selectedIcon;

  return (
    <div className="dark min-h-screen bg-background text-foreground">
      <aside className="fixed inset-y-0 left-0 z-40 hidden w-[224px] flex-col border-r border-border bg-background lg:flex">
        <div className="flex h-[66px] items-center gap-3 border-b border-border px-5">
          <span className="flex h-8 w-8 items-center justify-center border border-primary/30 bg-primary/10 text-primary">
            <Activity className="h-4 w-4" />
          </span>
          <div>
            <p className="text-[15px] font-bold leading-4 tracking-normal">TechFeed</p>
            <p className="mt-1 font-mono text-[9px] uppercase text-muted-foreground">Personal news desk</p>
          </div>
        </div>
        <nav aria-label="Main navigation" className="px-3 py-5">
          <p className="mb-2 px-2 font-mono text-[9px] font-semibold uppercase text-muted-foreground">
            Reading
          </p>
          {navigation
            .filter((item) => item.group === "feed")
            .map((item) => (
              <NavigationItem key={item.id} item={item} active={view === item.id} onSelect={setView} />
            ))}
          <p className="mb-2 mt-6 px-2 font-mono text-[9px] font-semibold uppercase text-muted-foreground">
            Workspace
          </p>
          {navigation
            .filter((item) => item.group === "system")
            .map((item) => (
              <NavigationItem key={item.id} item={item} active={view === item.id} onSelect={setView} />
            ))}
        </nav>
        <div className="mt-auto border-t border-border px-4 py-4">
          <div className="flex items-center gap-2 text-[10px] font-semibold uppercase text-warning">
            <span className="h-1.5 w-1.5 rounded-full bg-warning" /> Sample data
          </div>
          <p className="mt-2 text-[10px] leading-4 text-muted-foreground">
            Local demo content only. News and provider incidents are not live.
          </p>
          <p className="mt-3 font-mono text-[9px] text-muted-foreground/70">TECHFEED · FRONTEND DEMO</p>
        </div>
      </aside>

      <div className="min-h-screen lg:pl-[224px]">
        <header className="sticky top-0 z-30 border-b border-border bg-background/95 backdrop-blur-sm">
          <div className="flex min-h-[66px] items-center justify-between gap-3 px-4 md:px-7">
            <div className="flex min-w-0 items-center gap-3">
              <span className="flex h-8 w-8 shrink-0 items-center justify-center border border-primary/30 bg-primary/10 text-primary lg:hidden">
                <Activity className="h-4 w-4" />
              </span>
              <div className="min-w-0">
                <p className="font-mono text-[9px] font-semibold uppercase text-muted-foreground">
                  TechFeed <span className="text-border">/</span> Local demo
                </p>
                <h1 className="truncate text-base font-semibold leading-5">{viewTitles[view]}</h1>
              </div>
            </div>
            <div className="flex shrink-0 items-center gap-2">
              <span className="hidden items-center gap-1.5 border border-warning/25 bg-warning/5 px-2 py-1 font-mono text-[9px] font-semibold uppercase text-warning sm:inline-flex">
                <span className="h-1.5 w-1.5 rounded-full bg-warning" /> Not live
              </span>
              {(view === "all" || view === "unread" || view === "bookmarks") && (
                <Button
                  variant="outline"
                  size="sm"
                  className="h-8 gap-1.5 px-2.5 text-[10px] sm:px-3 sm:text-xs"
                  onClick={markAllRead}
                >
                  <CheckCheck className="h-3.5 w-3.5" />
                  <span className="hidden sm:inline">Mark all read</span>
                  <span className="sm:hidden">Read all</span>
                </Button>
              )}
            </div>
          </div>
          <nav aria-label="Mobile navigation" className="flex gap-1 overflow-x-auto border-t border-border/70 px-3 py-1.5 lg:hidden">
            {navigation.map((item) => (
              <NavigationItem key={item.id} item={item} active={view === item.id} onSelect={setView} compact />
            ))}
          </nav>
        </header>

        <main className="mx-auto w-full max-w-[1480px] px-4 pb-10 pt-5 md:px-7 md:pt-7">
          <div className="mb-5 flex flex-wrap items-center gap-x-2 gap-y-1 border-b border-warning/20 bg-warning/5 px-3 py-2 font-mono text-[9px] uppercase text-warning sm:text-[10px]">
            <CircleHelp className="h-3.5 w-3.5 shrink-0" />
            <span>Sample dataset · not connected to publishers or provider status pages</span>
          </div>

          {(view === "all" || view === "unread" || view === "bookmarks") && (
            <div className="grid items-start gap-7 xl:grid-cols-[minmax(0,1fr)_286px]">
              <section className="min-w-0">
                <div className="mb-4 flex flex-wrap items-end justify-between gap-3">
                  <div>
                    <p className="font-mono text-[10px] font-semibold uppercase text-primary">
                      {view === "all" ? "Unified feed" : view === "unread" ? "Needs review" : "Saved for later"}
                    </p>
                    <h2 className="mt-1 text-xl font-semibold tracking-normal text-foreground">
                      {viewTitles[view]}
                    </h2>
                  </div>
                  <p className="font-mono text-[10px] text-muted-foreground">
                    {filteredArticles.length} {filteredArticles.length === 1 ? "item" : "items"}
                    <span className="mx-1.5 text-border">/</span>
                    {view === "all" ? `${articles.length} sample articles` : `${activeFeedArticles.length} in active feeds`}
                  </p>
                </div>

                <div className="mb-3 grid gap-2 sm:grid-cols-[minmax(180px,1.3fr)_repeat(2,minmax(130px,1fr))] xl:grid-cols-[minmax(190px,1.5fr)_repeat(4,minmax(110px,1fr))]">
                  <div className="relative">
                    <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground" />
                    <Input
                      value={filters.query}
                      onChange={(event) => updateFilter("query", event.target.value)}
                      aria-label="Search the feed"
                      placeholder="Search headlines, sources..."
                      className="h-8 pl-8 text-xs"
                    />
                  </div>
                  <FilterSelect
                    label="Filter by category"
                    value={filters.category}
                    onValueChange={(value) => updateFilter("category", value)}
                    options={[
                      { value: "all", label: "All categories" },
                      ...categories.map((category) => ({ value: category, label: category })),
                    ]}
                  />
                  <FilterSelect
                    label="Filter by source"
                    value={filters.sourceId}
                    onValueChange={(value) => updateFilter("sourceId", value)}
                    options={[
                      { value: "all", label: "All sources" },
                      ...sources.map((source) => ({ value: source.id, label: source.name })),
                    ]}
                  />
                  <FilterSelect
                    label="Filter by publication date"
                    value={filters.dateRange}
                    onValueChange={(value) => updateFilter("dateRange", value)}
                    options={[
                      { value: "all", label: "Any date" },
                      { value: "24h", label: "Past 24 hours" },
                      { value: "7d", label: "Past 7 days" },
                      { value: "30d", label: "Past 30 days" },
                    ]}
                  />
                  <FilterSelect
                    label="Filter by content type"
                    value={filters.contentType}
                    onValueChange={(value) => updateFilter("contentType", value)}
                    options={[
                      { value: "all", label: "All content types" },
                      ...contentTypes.map((contentType) => ({ value: contentType, label: contentType })),
                    ]}
                  />
                </div>

                <div className="mb-3 flex flex-wrap items-center justify-between gap-2 border-b border-border pb-3">
                  <div className="flex items-center gap-2">
                    <ListFilter className="h-3.5 w-3.5 text-muted-foreground" />
                    <span className="text-[11px] text-muted-foreground">Unread only</span>
                    <Switch
                      checked={filters.unreadOnly || view === "unread"}
                      disabled={view === "unread"}
                      onCheckedChange={(checked) => updateFilter("unreadOnly", checked)}
                      aria-label="Show unread articles only"
                      className="scale-90"
                    />
                  </div>
                  <div className="flex items-center gap-1.5">
                    <Button
                      variant="ghost"
                      size="sm"
                      className="h-7 gap-1.5 px-2 text-[10px] text-muted-foreground"
                      onClick={() => updateFilter("sortOrder", filters.sortOrder === "newest" ? "oldest" : "newest")}
                    >
                      {filters.sortOrder === "newest" ? <ArrowDown className="h-3 w-3" /> : <ArrowUp className="h-3 w-3" />}
                      {filters.sortOrder === "newest" ? "Newest first" : "Oldest first"}
                      <ArrowUpDown className="h-3 w-3 opacity-60" />
                    </Button>
                    <Button
                      variant="ghost"
                      size="sm"
                      className="h-7 gap-1.5 px-2 text-[10px] text-muted-foreground"
                      onClick={resetFilters}
                    >
                      <FilterX className="h-3 w-3" /> Reset
                    </Button>
                  </div>
                </div>

                {visibleArticles.length > 0 ? (
                  <div className="divide-y divide-border/70">
                    {visibleArticles.map((article) => (
                      <ArticleRow
                        key={article.id}
                        article={article}
                        isRead={readSet.has(article.id)}
                        isBookmarked={bookmarkSet.has(article.id)}
                        showDescription={settings.showDescriptions}
                        density={settings.density}
                        onToggleRead={toggleRead}
                        onToggleBookmark={toggleBookmark}
                      />
                    ))}
                  </div>
                ) : (
                  <div className="border-y border-border py-12 text-center">
                    <Newspaper className="mx-auto h-5 w-5 text-muted-foreground" />
                    <p className="mt-3 text-sm font-medium text-foreground">No articles match this view</p>
                    <p className="mt-1 text-xs text-muted-foreground">Try another filter or return to All News.</p>
                    <Button variant="outline" size="sm" className="mt-4" onClick={resetFilters}>
                      Clear filters
                    </Button>
                  </div>
                )}

                <div className="flex items-center justify-between border-t border-border py-4">
                  <p className="font-mono text-[10px] text-muted-foreground">
                    PAGE {currentPage + 1} OF {totalPages}
                  </p>
                  <div className="flex items-center gap-1.5">
                    <Button
                      variant="outline"
                      size="icon"
                      aria-label="Previous page"
                      disabled={currentPage === 0}
                      onClick={() => setPage((current) => Math.max(0, current - 1))}
                      className="h-8 w-8"
                    >
                      <ChevronLeft />
                    </Button>
                    <Button
                      variant="outline"
                      size="icon"
                      aria-label="Next page"
                      disabled={currentPage >= totalPages - 1}
                      onClick={() => setPage((current) => Math.min(totalPages - 1, current + 1))}
                      className="h-8 w-8"
                    >
                      <ChevronRight />
                    </Button>
                  </div>
                </div>
              </section>

              <aside className="hidden xl:block">
                <section className="border-y border-border py-4">
                  <div className="flex items-center justify-between">
                    <h2 className="font-mono text-[10px] font-semibold uppercase text-foreground">Feed snapshot</h2>
                    <span className="font-mono text-[9px] uppercase text-warning">Sample</span>
                  </div>
                  <div className="mt-4 grid grid-cols-2 gap-x-3 gap-y-5">
                    <StatBlock label="Unread" value={String(unreadCount)} detail="in enabled feeds" />
                    <StatBlock label="Bookmarks" value={String(bookmarkedIds.length)} detail="saved locally" />
                    <StatBlock label="Sources" value={String(enabledSources.length)} detail="enabled in this browser" />
                    <StatBlock label="New today" value={String(newArticleCount)} detail="sample timestamps" />
                  </div>
                </section>
                <section className="border-b border-border py-4">
                  <h2 className="font-mono text-[10px] font-semibold uppercase text-foreground">Latest advisories</h2>
                  {securityAdvisories.slice(0, 3).map((article) => (
                    <div key={article.id} className="border-b border-border/70 py-3 last:border-0">
                      <p className="font-mono text-[9px] uppercase text-warning">Sample advisory</p>
                      <p className="mt-1 text-xs font-medium leading-5 text-foreground">{article.title}</p>
                      <p className="mt-1 text-[10px] text-muted-foreground">
                        {article.sourceName} · {formatTimestamp(article.publishedAt)} UTC
                      </p>
                    </div>
                  ))}
                </section>
                <section className="border-b border-border py-4">
                  <div className="flex items-center justify-between gap-2">
                    <h2 className="font-mono text-[10px] font-semibold uppercase text-foreground">Incident sample</h2>
                    <span className="font-mono text-[9px] text-muted-foreground">NOT LIVE</span>
                  </div>
                  {openIncidents.slice(0, 2).map((incident) => (
                    <div key={incident.id} className="border-b border-border/70 py-3 last:border-0">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-[11px] font-semibold text-foreground">{incident.provider}</span>
                        <span className={`font-mono text-[9px] uppercase ${statusColor(incident.status).split(" ").at(-1)}`}>
                          {incident.status}
                        </span>
                      </div>
                      <p className="mt-1 text-[11px] leading-4 text-muted-foreground">{incident.service}</p>
                    </div>
                  ))}
                </section>
                <p className="mt-4 text-[10px] leading-4 text-muted-foreground">
                  News links point to example.com. Sample incidents are not provider status reports.
                </p>
              </aside>
            </div>
          )}

          {view === "overview" && (
            <OverviewPanel
              articles={articles}
              activeArticles={activeFeedArticles}
              sources={sources}
              unreadCount={unreadCount}
              newArticleCount={newArticleCount}
              incidents={incidents}
              onOpenArticle={(articleId) => {
                setView("all");
                setFilters(emptyFilters);
                setPage(0);
                if (!readSet.has(articleId)) toggleRead(articleId);
              }}
            />
          )}

          {view === "incidents" && (
            <IncidentsPanel
              incidents={incidents}
              expandedId={incidentExpandedId}
              onToggle={(id) => setIncidentExpandedId((current) => (current === id ? "" : id))}
            />
          )}

          {view === "sources" && (
            <SourcesPanel
              sources={sources}
              visibleCuratedSources={visibleCuratedSources}
              sourceCategory={sourceCategory}
              sourceSearch={sourceSearch}
              showAddSource={showAddSource}
              onCategoryChange={setSourceCategory}
              onSearchChange={setSourceSearch}
              onToggle={toggleSource}
              onToggleAddForm={() => setShowAddSource((current) => !current)}
              onAdd={addCustomSource}
              onUpdate={updateCustomSource}
              onRemove={removeCustomSource}
            />
          )}

          {view === "settings" && <SettingsPanel settings={settings} onChange={setSetting} />}

          <footer className="mt-8 flex flex-wrap items-center justify-between gap-2 border-t border-border pt-3 font-mono text-[9px] uppercase text-muted-foreground/70">
            <span>TechFeed · Local frontend demo</span>
            <span>Sample content only · no live collection</span>
          </footer>
        </main>
      </div>
    </div>
  );
}

function NavigationItem({
  item,
  active,
  onSelect,
  compact = false,
}: {
  item: (typeof navigation)[number];
  active: boolean;
  onSelect: (view: AppView) => void;
  compact?: boolean;
}) {
  const Icon = item.icon;
  return (
    <Button
      type="button"
      variant="ghost"
      size="sm"
      aria-current={active ? "page" : undefined}
      onClick={() => onSelect(item.id)}
      className={`h-9 shrink-0 justify-start gap-2.5 rounded-sm px-2.5 text-xs ${compact ? "h-8 px-2" : "mb-0.5 w-full"} ${active ? "bg-primary/10 text-primary hover:bg-primary/15 hover:text-primary" : "text-muted-foreground"}`}
    >
      <Icon className="h-3.5 w-3.5 shrink-0" />
      <span>{item.label}</span>
    </Button>
  );
}

function OverviewPanel({
  articles,
  activeArticles,
  sources,
  unreadCount,
  newArticleCount,
  incidents,
  onOpenArticle,
}: {
  articles: Article[];
  activeArticles: Article[];
  sources: FeedSource[];
  unreadCount: number;
  newArticleCount: number;
  incidents: ServiceIncident[];
  onOpenArticle: (articleId: string) => void;
}) {
  const categoryCounts = categories.map((category) => ({
    category,
    count: activeArticles.filter((article) => article.category === category).length,
  }));
  const securityAdvisories = activeArticles.filter(
    (article) => article.contentType === "Security advisory",
  );
  const currentIncidents = incidents.filter((incident) => incident.status !== "Resolved");
  const enabledCount = sources.filter((source) => source.enabled).length;

  return (
    <div>
      <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="font-mono text-[10px] font-semibold uppercase text-primary">Collection snapshot</p>
          <h2 className="mt-1 text-xl font-semibold">Overview</h2>
        </div>
        <p className="font-mono text-[10px] uppercase text-warning">Sample data · not live</p>
      </div>
      <div className="grid grid-cols-2 gap-x-4 gap-y-6 border-y border-border py-5 sm:grid-cols-4">
        <StatBlock label="Total articles" value={String(articles.length)} detail="in sample dataset" />
        <StatBlock label="New articles" value={String(newArticleCount)} detail="sample timestamps · 24h" />
        <StatBlock label="Unread articles" value={String(unreadCount)} detail="in enabled feeds" />
        <StatBlock label="Enabled sources" value={String(enabledCount)} detail="local source settings" />
      </div>

      <div className="mt-7 grid gap-8 xl:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
        <section>
          <div className="mb-3 flex items-center justify-between gap-2">
            <h3 className="font-mono text-[11px] font-semibold uppercase">Category distribution</h3>
            <span className="text-[10px] text-muted-foreground">enabled sample articles</span>
          </div>
          <div className="divide-y divide-border/70 border-y border-border">
            {categoryCounts.map(({ category, count }) => (
              <div key={category} className="grid grid-cols-[minmax(0,1fr)_30px] items-center gap-3 py-2.5">
                <div>
                  <div className="mb-1.5 flex items-center justify-between gap-3 text-[11px]">
                    <span className="text-foreground/90">{category}</span>
                    <span className="font-mono text-muted-foreground">{count}</span>
                  </div>
                  <progress
                    className="category-meter"
                    value={count}
                    max={Math.max(1, activeArticles.length)}
                    aria-label={`${category}: ${count} sample articles`}
                  />
                </div>
              </div>
            ))}
          </div>
        </section>

        <section>
          <div className="mb-3 flex items-center justify-between gap-2">
            <h3 className="font-mono text-[11px] font-semibold uppercase">Recently added</h3>
            <span className="text-[10px] text-muted-foreground">latest sample entries</span>
          </div>
          <div className="divide-y divide-border/70 border-y border-border">
            {activeArticles.slice(0, 5).map((article) => (
              <button
                key={article.id}
                type="button"
                onClick={() => onOpenArticle(article.id)}
                className="flex w-full items-start justify-between gap-4 py-3 text-left hover:bg-muted/20"
              >
                <span className="min-w-0">
                  <span className="block text-xs font-medium leading-5 text-foreground">{article.title}</span>
                  <span className="mt-1 block text-[10px] text-muted-foreground">{article.sourceName} · {article.category}</span>
                </span>
                <time className="shrink-0 font-mono text-[9px] text-muted-foreground" dateTime={article.publishedAt}>
                  {formatTimestamp(article.publishedAt)}
                </time>
              </button>
            ))}
          </div>

          <div className="mt-7 grid gap-7 md:grid-cols-2">
            <div>
              <h3 className="mb-2 font-mono text-[10px] font-semibold uppercase">Security advisories</h3>
              {securityAdvisories.slice(0, 3).map((article) => (
                <div key={article.id} className="border-t border-border/70 py-2.5">
                  <p className="text-[11px] font-medium leading-4">{article.title}</p>
                  <p className="mt-1 font-mono text-[9px] text-muted-foreground">
                    {article.sourceName} · {formatTimestamp(article.publishedAt)} UTC
                  </p>
                </div>
              ))}
            </div>
            <div>
              <h3 className="mb-2 font-mono text-[10px] font-semibold uppercase">Service incidents</h3>
              <p className="mb-2 font-mono text-[9px] uppercase text-warning">Illustrative history · not provider data</p>
              {currentIncidents.slice(0, 3).map((incident) => (
                <div key={incident.id} className="border-t border-border/70 py-2.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[11px] font-semibold">{incident.provider}</span>
                    <span className={`font-mono text-[9px] uppercase ${statusColor(incident.status).split(" ").at(-1)}`}>
                      {incident.status}
                    </span>
                  </div>
                  <p className="mt-1 text-[10px] text-muted-foreground">{incident.service}</p>
                </div>
              ))}
            </div>
          </div>
        </section>
      </div>

      <section className="mt-7 border-y border-border py-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="font-mono text-[11px] font-semibold uppercase">Feed source health</h3>
            <p className="mt-1 text-xs text-muted-foreground">Directory and enabled-state snapshot; connection health is not checked.</p>
          </div>
          <Badge variant="outline" className="h-6 rounded-sm border-warning/30 text-[10px] text-warning">
            Local catalog only
          </Badge>
        </div>
        <div className="mt-3 flex flex-wrap gap-x-5 gap-y-2 font-mono text-[10px] uppercase text-muted-foreground">
          <span><span className="text-primary">{enabledCount}</span> enabled</span>
          <span><span className="text-warning">{sources.length - enabledCount}</span> paused</span>
          <span><span className="text-warning">0</span> connections tested</span>
        </div>
      </section>
    </div>
  );
}

function IncidentsPanel({
  incidents,
  expandedId,
  onToggle,
}: {
  incidents: ServiceIncident[];
  expandedId: string;
  onToggle: (id: string) => void;
}) {
  const providers = [...new Set(incidents.map((incident) => incident.provider))];
  return (
    <div className="max-w-5xl">
      <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="font-mono text-[10px] font-semibold uppercase text-primary">Provider status archive</p>
          <h2 className="mt-1 text-xl font-semibold">Service Incidents</h2>
        </div>
        <p className="font-mono text-[10px] uppercase text-warning">Sample history · no live status checks</p>
      </div>
      <div className="mb-5 flex flex-wrap gap-2 border-y border-border py-3">
        {providers.map((provider) => (
          <Badge key={provider} variant="outline" className="h-6 rounded-sm px-2 text-[10px]">
            {provider}
          </Badge>
        ))}
      </div>
      <div className="divide-y-0 border-y border-border">
        {incidents.map((incident) => (
          <IncidentRow
            key={incident.id}
            incident={incident}
            expanded={expandedId === incident.id}
            onToggle={() => onToggle(incident.id)}
          />
        ))}
      </div>
    </div>
  );
}

function SourcesPanel({
  sources,
  visibleCuratedSources,
  sourceCategory,
  sourceSearch,
  showAddSource,
  onCategoryChange,
  onSearchChange,
  onToggle,
  onToggleAddForm,
  onAdd,
  onUpdate,
  onRemove,
}: {
  sources: FeedSource[];
  visibleCuratedSources: FeedSource[];
  sourceCategory: string;
  sourceSearch: string;
  showAddSource: boolean;
  onCategoryChange: (value: string) => void;
  onSearchChange: (value: string) => void;
  onToggle: (id: string) => void;
  onToggleAddForm: () => void;
  onAdd: (source: FeedSource) => void;
  onUpdate: (sourceId: string, name: string, url: string, protocol: FeedProtocol) => boolean;
  onRemove: (id: string) => void;
}) {
  const customSources = sources.filter((source) => !source.curated);
  const enabledSources = sources.filter((source) => source.enabled).length;

  return (
    <div className="max-w-5xl">
      <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="font-mono text-[10px] font-semibold uppercase text-primary">Feed catalog</p>
          <h2 className="mt-1 text-xl font-semibold">Sources</h2>
        </div>
        <p className="font-mono text-[10px] text-muted-foreground">{enabledSources} enabled · not connected</p>
      </div>

      <section>
        <div className="flex flex-wrap items-center justify-between gap-3 border-y border-border py-3">
          <div>
            <h3 className="font-mono text-[11px] font-semibold uppercase">Source Directory</h3>
            <p className="mt-1 text-[11px] text-muted-foreground">Curated publisher listings · sample directory</p>
          </div>
          <span className="font-mono text-[10px] text-muted-foreground">{visibleCuratedSources.length} listed</span>
        </div>
        <div className="my-3 grid gap-2 sm:grid-cols-[minmax(180px,1fr)_190px]">
          <div className="relative">
            <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground" />
            <Input
              value={sourceSearch}
              onChange={(event) => onSearchChange(event.target.value)}
              placeholder="Search publishers..."
              aria-label="Search curated sources"
              className="h-8 pl-8 text-xs"
            />
          </div>
          <FilterSelect
            label="Filter sources by category"
            value={sourceCategory}
            onValueChange={onCategoryChange}
            options={[
              { value: "all", label: "All categories" },
              ...categories.map((category) => ({ value: category, label: category })),
            ]}
          />
        </div>
        <div className="divide-y divide-border/70 border-y border-border">
          {visibleCuratedSources.map((source) => (
            <DirectorySourceRow key={source.id} source={source} onToggle={() => onToggle(source.id)} />
          ))}
          {visibleCuratedSources.length === 0 && (
            <p className="py-8 text-center text-xs text-muted-foreground">No sources match this search.</p>
          )}
        </div>
      </section>

      <section className="mt-8">
        <div className="flex flex-wrap items-center justify-between gap-3 border-y border-border py-3">
          <div>
            <h3 className="font-mono text-[11px] font-semibold uppercase">Custom Sources</h3>
            <p className="mt-1 text-[11px] text-muted-foreground">RSS, Atom, and JSON Feed addresses saved in this browser</p>
          </div>
          <Button variant="outline" size="sm" className="h-8" onClick={onToggleAddForm}>
            {showAddSource ? <X className="h-3.5 w-3.5" /> : <Plus className="h-3.5 w-3.5" />}
            {showAddSource ? "Close" : "Add custom source"}
          </Button>
        </div>
        {showAddSource && <AddSourceForm onAdd={onAdd} />}
        <div className="divide-y divide-border/70 border-b border-border">
          {customSources.map((source) => (
            <CustomSourceRow
              key={source.id}
              source={source}
              onToggle={() => onToggle(source.id)}
              onUpdate={(name, url, protocol) => onUpdate(source.id, name, url, protocol)}
              onRemove={() => onRemove(source.id)}
            />
          ))}
          {customSources.length === 0 && !showAddSource && (
            <p className="py-6 text-xs text-muted-foreground">No custom sources added.</p>
          )}
        </div>
      </section>
      <p className="mt-4 text-[10px] leading-4 text-muted-foreground">
        Source addresses are stored locally. TechFeed does not fetch feeds or verify connectivity in this demo.
      </p>
    </div>
  );
}

function SettingsPanel({
  settings,
  onChange,
}: {
  settings: FeedSettings;
  onChange: <Key extends keyof FeedSettings>(key: Key, value: FeedSettings[Key]) => void;
}) {
  return (
    <div className="max-w-4xl">
      <div className="mb-5">
        <p className="font-mono text-[10px] font-semibold uppercase text-primary">Reader preferences</p>
        <h2 className="mt-1 text-xl font-semibold">Settings</h2>
      </div>

      <section className="border-y border-border">
        <div className="border-b border-border/70 py-4">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div>
              <h3 className="text-sm font-semibold">Feed refresh interval</h3>
              <p className="mt-1 text-xs text-muted-foreground">Used when a feed service is connected. No refresh runs in this demo.</p>
            </div>
            <div className="w-36">
              <FilterSelect
                label="Feed refresh interval"
                value={String(settings.refreshIntervalMinutes)}
                onValueChange={(value) => onChange("refreshIntervalMinutes", Number(value))}
                options={[
                  { value: "5", label: "5 minutes" },
                  { value: "15", label: "15 minutes" },
                  { value: "30", label: "30 minutes" },
                  { value: "60", label: "60 minutes" },
                ]}
              />
            </div>
          </div>
        </div>
        <div className="border-b border-border/70 py-4">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div>
              <h3 className="text-sm font-semibold">Article retention</h3>
              <p className="mt-1 text-xs text-muted-foreground">Keep the full reading history when a database is configured.</p>
            </div>
            <Badge variant="outline" className="h-7 rounded-sm px-2.5 text-xs">Indefinite</Badge>
          </div>
        </div>
        <div className="border-b border-border/70 py-4">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div>
              <h3 className="text-sm font-semibold">Display density</h3>
              <p className="mt-1 text-xs text-muted-foreground">Choose the amount of space between feed entries.</p>
            </div>
            <div className="flex border border-border p-0.5">
              <Button
                variant={settings.density === "compact" ? "secondary" : "ghost"}
                size="sm"
                className="h-7 rounded-sm px-3 text-[10px]"
                aria-pressed={settings.density === "compact"}
                onClick={() => onChange("density", "compact")}
              >
                Compact
              </Button>
              <Button
                variant={settings.density === "comfortable" ? "secondary" : "ghost"}
                size="sm"
                className="h-7 rounded-sm px-3 text-[10px]"
                aria-pressed={settings.density === "comfortable"}
                onClick={() => onChange("density", "comfortable")}
              >
                Comfortable
              </Button>
            </div>
          </div>
        </div>
        <div className="py-4">
          <div className="flex items-center justify-between gap-4">
            <div>
              <h3 className="text-sm font-semibold">Publisher descriptions</h3>
              <p className="mt-1 text-xs text-muted-foreground">Show original descriptions beneath headlines.</p>
            </div>
            <Switch
              checked={settings.showDescriptions}
              onCheckedChange={(checked) => onChange("showDescriptions", checked)}
              aria-label="Show publisher descriptions"
            />
          </div>
        </div>
      </section>

      <section className="mt-8 border-y border-border py-4">
        <div className="flex items-start gap-3">
          <LockKeyhole className="mt-0.5 h-4 w-4 shrink-0 text-muted-foreground" />
          <div>
            <h3 className="text-sm font-semibold">Database backups</h3>
            <p className="mt-1 max-w-2xl text-xs leading-5 text-muted-foreground">
              No database is connected. Reading state, bookmarks, custom sources, and preferences are saved in this browser only; database backups are not being created.
            </p>
          </div>
        </div>
      </section>

      <section className="mt-8 border-y border-border py-4">
        <div className="flex items-start gap-3">
          <Globe2 className="mt-0.5 h-4 w-4 shrink-0 text-muted-foreground" />
          <div>
            <h3 className="text-sm font-semibold">Application information</h3>
            <dl className="mt-3 grid gap-2 text-xs sm:grid-cols-[150px_minmax(0,1fr)]">
              <dt className="text-muted-foreground">Application</dt><dd>TechFeed</dd>
              <dt className="text-muted-foreground">Build</dt><dd>Frontend demonstration</dd>
              <dt className="text-muted-foreground">Content source</dt><dd>Static sample dataset · not live news</dd>
              <dt className="text-muted-foreground">Feed connection</dt><dd>Not connected</dd>
            </dl>
          </div>
        </div>
      </section>
      <p className="mt-4 text-[10px] text-muted-foreground">Preference changes are stored locally in this browser.</p>
    </div>
  );
}