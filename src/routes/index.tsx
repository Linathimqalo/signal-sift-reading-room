import { createFileRoute } from "@tanstack/react-router";
import { TechFeedApp } from "@/components/techfeed/TechFeedApp";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "TechFeed — Technology News Desk" },
      {
        name: "description",
        content:
          "A focused personal technology news desk for curated updates, security advisories, and service incidents.",
      },
      { property: "og:title", content: "TechFeed — Technology News Desk" },
      {
        property: "og:description",
        content:
          "A focused personal technology news desk for curated updates, security advisories, and service incidents.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Index,
});

function Index() {
  return <TechFeedApp />;
}
