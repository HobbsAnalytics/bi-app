import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { DollarSign, Package, Percent } from "lucide-react";

interface DashboardSummary {
  total_revenue: number;
  total_orders: number;
  avg_discount: number;
}

interface SummaryCardsProps {
  summary: DashboardSummary;
}

export function SummaryCards({ summary }: SummaryCardsProps) {
  const cards = [
    {
      title: "Total Revenue",
      value: `$${(summary.total_revenue / 1_000_000_000).toFixed(2)}B`,
      icon: DollarSign,
      description: "All-time revenue",
    },
    {
      title: "Total Orders",
      value: summary.total_orders.toLocaleString(),
      icon: Package,
      description: "Line items processed",
    },
    {
      title: "Avg Discount",
      value: `${(summary.avg_discount * 100).toFixed(1)}%`,
      icon: Percent,
      description: "Average discount rate",
    },
  ];

  return (
    <div className="grid gap-4 md:grid-cols-3">
      {cards.map((card) => (
        <Card key={card.title} className="border-primary/20">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">{card.title}</CardTitle>
            <card.icon className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{card.value}</div>
            <p className="text-xs text-muted-foreground">{card.description}</p>
          </CardContent>
        </Card>
      ))}
    </div>
  );
}
