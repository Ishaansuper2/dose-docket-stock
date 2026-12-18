import { createFileRoute } from "@tanstack/react-router";
import { StockTab } from "@/components/medman/StockTab";

export const Route = createFileRoute("/stock")({
  validateSearch: (search: Record<string, unknown>): { view?: "cabinet" } =>
    search["view"] === "cabinet" ? { view: "cabinet" } : {},
  head: () => ({
    meta: [
      { title: "Medicine Cabinet — MedMan" },
      { name: "description", content: "Check how many days each medicine will last, expiry dates, and restock when low." },
      { property: "og:title", content: "Medicine Cabinet — MedMan" },
      { property: "og:description", content: "Check how many days each medicine will last, expiry dates, and restock when low." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: StockPage,
});

function StockPage() {
  const { view } = Route.useSearch();
  return <StockTab view={view ?? "active"} />;
}
