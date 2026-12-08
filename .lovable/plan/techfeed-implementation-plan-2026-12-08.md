# TechFeed implementation plan

## User experience
- Replace the starter placeholder with a dense, dark, responsive TechFeed application; All News is the default view.
- Provide seven working navigation views: All News, Unread, Bookmarks, Overview, Service Incidents, Sources, and Settings.
- Build the unified feed with search, category/source/date/content-type/unread filters, sort order, pagination, read/unread, bookmarks, and original-source links.
- Provide a separate incident history view, curated and custom source management, and editable feed/display settings with a clearly labeled local mock backup state.

## Data and implementation
- Define reusable TypeScript models and realistic mock JSON in a centralized service layer that can later be replaced by a FastAPI client without changing the UI.
- Persist only local UI preferences, read state, bookmarks, and custom source settings in the browser; label all sample records as mock data and do not simulate live refreshes.
- Keep the app on the root page with in-app navigation, use existing UI primitives and semantic design tokens, and add route metadata.
- Add focused tests for the requested categories and for keeping incidents out of article results, then verify the primary feed and interactions in the preview.
