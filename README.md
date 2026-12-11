# Signal Sift Reading Room

TechFeed — Frontend Development Brief



Build a personal technology news aggregation website called TechFeed.



Technology



- React

- Vite

- TypeScript

- Tailwind CSS

- Lucide React icons



Design direction



Create a modern, dense, dark-mode technology news interface inspired by Hacker News and professional news terminals.



Prioritise readability, information density, fast navigation and a clean visual hierarchy.



Avoid oversized cards, unnecessary animations, excessive whitespace and decorative elements.



The interface must be responsive for desktop, tablet and mobile.



Main navigation



1. All News

2. Unread

3. Bookmarks

4. Overview

5. Service Incidents

6. Sources

7. Settings



All News should be the default landing page.



1. All News



Create a unified chronological news feed.



Every article should display:



- Headline

- Source name

- Publication timestamp

- Category

- Original publisher description

- Content type

- Read/unread indicator

- Bookmark control

- Link to original article



Content types:



- News

- Official announcements

- Security advisories

- Community discussions



Provide category filters:



- Cybersecurity

- Vulnerabilities

- Cloud

- Infrastructure

- Enterprise Technology

- DevOps & Engineering

- General Technology

- South African Technology



Include:



- Search bar

- Category filtering

- Source filtering

- Date filtering

- Content-type filtering

- Unread-only filtering

- Newest/oldest sorting

- Pagination or infinite scrolling



2. Unread



Display only articles not marked as read.



Allow users to mark articles as read or unread.



3. Bookmarks



Display bookmarked articles.



Allow bookmarking and unbookmarking without losing reading history.



4. Overview



Create a compact dashboard containing:



- Total articles collected

- New articles

- Unread articles

- Category distribution

- Recently added articles

- Latest security advisories

- Current service incidents

- Feed source health



This is a snapshot of collected information, not AI-generated analysis.



5. Service Incidents



This must be completely separate from the unified news feed.



Display service incidents from providers such as:



- AWS

- Microsoft Azure

- Cloudflare

- GitHub

- Google Cloud



Display:



- Provider

- Affected service

- Incident title

- Incident status

- Last update

- Incident history



Incident states should include:



- Investigating

- Identified

- Monitoring

- Resolved

- Maintenance



Group incident updates under the same incident wherever possible.



6. Sources



Create a source management interface with two sections:



Source Directory



- Browse curated sources.

- Filter by category.

- View publisher information.

- Add a source to the active feed.

- Display whether a source is enabled.



Custom Sources



- Add RSS, Atom or supported JSON feed URLs.

- View source information.

- Enable and disable sources.

- Edit and remove custom sources.

- Display validation and connection status.



7. Settings



Include:



- Feed refresh interval (default 15 minutes).

- Article retention (indefinite).

- Display preferences.

- Database backup information.

- Application information.



8. Development requirements



Initially use realistic mock JSON data.



Create reusable components and strongly typed TypeScript interfaces.



Keep the frontend independent of the mock data implementation so it can later connect to a FastAPI REST backend without requiring a UI rewrite.



Centralise API calls in a service layer.



Do not implement artificial live statuses or pretend mock articles are real live news.



Do not introduce paid API dependencies, AI summarisation or unnecessary authentication.



Deliver a complete, navigable frontend with all the above sections and working local UI interactions.

This project was built with [Lovable](https://lovable.dev).

**Live app**: https://signal-sift-reading-room.lovable.app

## Build with Lovable

Continue developing this project in the [Lovable editor](https://lovable.dev/projects/ee67c33c-386c-4449-ba99-32be80811383).

- **Ship faster**: describe what you want to build and Lovable handles the code.
- **Stay in sync**: every change made in Lovable is committed straight to this repository.
- **Full ownership**: this code is yours. Push to `main` on GitHub and your changes sync back into Lovable, ready for your next prompt.

## Development

Prefer working locally? You need Node.js and npm — [install with nvm](https://github.com/nvm-sh/nvm#installing-and-updating).

```sh
git clone <this-repository-url>
cd <repository-name>
npm i
npm run dev
```
