import { createFileRoute } from "@tanstack/react-router";
import { ScheduleTab } from "@/components/medman/ScheduleTab";

export const Route = createFileRoute("/schedule")({
  head: () => ({
    meta: [
      { title: "My Routines — MedMan" },
      { name: "description", content: "Your active medicine routines with dosage, times, food timing and course length." },
      { property: "og:title", content: "My Routines — MedMan" },
      { property: "og:description", content: "Your active medicine routines with dosage, times, food timing and course length." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: ScheduleTab,
});
