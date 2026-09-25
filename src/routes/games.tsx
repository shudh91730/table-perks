import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { Gamepad2 } from "lucide-react";
import { z } from "zod";
import { CustomerShell } from "@/components/customer/CustomerShell";
import { StopClock } from "@/components/games/StopClock";
import { ChefMatch } from "@/components/games/ChefMatch";
import { orderQuery } from "@/lib/queries";
import { useStore } from "@/lib/store";

export const Route = createFileRoute("/games")({
  validateSearch: (s) => z.object({ order: z.string().uuid().optional().catch(undefined) }).parse(s),
  head: () => ({
    meta: [
      { title: "Table Lounge — Wait & Win at Ember & Oak" },
      { name: "description", content: "Play quick games while your food is cooking and win free drinks or unlock the secret menu." },
      { property: "og:title", content: "Table Lounge — Wait & Win" },
      { property: "og:description", content: "Play quick games while you wait and win free drinks or the secret menu." },
    ],
  }),
  component: GamesPage,
});

function GamesPage() {
  const { order: orderParam } = Route.useSearch();
  const { activeOrderId } = useStore();
  const orderId = orderParam ?? activeOrderId;
  const { data, isLoading } = useQuery({ ...orderQuery(orderId ?? "none"), enabled: !!orderId });

  return (
    <CustomerShell>
      <div className="mb-8 text-center">
        <p className="inline-flex items-center gap-2 rounded-full border border-accent/40 bg-accent/10 px-3 py-1 text-xs font-extrabold uppercase tracking-widest text-accent"><Gamepad2 className="h-4 w-4" /> Table Lounge</p>
        <h1 className="mt-3 text-4xl font-bold sm:text-5xl">Wait &amp; Win</h1>
        <p className="mt-2 text-muted-foreground">One attempt per game, per order. Good luck.</p>
      </div>
      {!orderId ? (
        <div className="mx-auto max-w-md rounded-3xl glass-card p-8 text-center">
          <p className="font-semibold">The lounge opens once you've placed an order.</p>
          <Link to="/menu" className="mt-4 inline-block rounded-full bg-primary px-5 py-2.5 font-bold text-primary-foreground">Browse the menu</Link>
        </div>
      ) : isLoading ? (
        <div className="grid gap-6 lg:grid-cols-2"><div className="h-[520px] animate-pulse rounded-3xl bg-secondary" /><div className="h-[520px] animate-pulse rounded-3xl bg-secondary" /></div>
      ) : !data?.order ? (
        <p className="text-center text-muted-foreground">We couldn't find that order.</p>
      ) : (
        <div className="grid gap-6 lg:grid-cols-2">
          <StopClock order={data.order} />
          <ChefMatch order={data.order} />
        </div>
      )}
    </CustomerShell>
  );
}
