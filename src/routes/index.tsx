import { createFileRoute } from "@tanstack/react-router";
import { HomeTab } from "@/components/medman/HomeTab";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Today's Meds — MedMan" },
      { name: "description", content: "See today's medicine doses by time of day and mark each one as taken or skipped." },
      { property: "og:title", content: "Today's Meds — MedMan" },
      { property: "og:description", content: "See today's medicine doses by time of day and mark each one as taken or skipped." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: HomeTab,
});
