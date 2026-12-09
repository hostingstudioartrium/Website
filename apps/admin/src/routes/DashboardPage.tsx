import { Link } from "react-router";
import { PublishCard } from "@/components/layout/PublishCard";
import { buttonVariants } from "@/components/ui/button";
import { Card, CardTitle } from "@/components/ui/card";
import { useApiHealth } from "@/hooks/useApiHealth";
import { cn } from "@/lib/utils";

export function DashboardPage() {
  const health = useApiHealth();

  return (
    <div className="max-w-3xl">
      <h1 className="text-2xl font-semibold">Dashboard</h1>
      <p className="mt-2 text-sm text-muted-foreground">Manage the projects and contact details shown on the ARTRIUM website.</p>

      <div className="mt-8 grid gap-4 sm:grid-cols-2">
        <Card>
          <CardTitle>Projects</CardTitle>
          <p className="mt-2 text-sm text-muted-foreground">Add, edit and publish works for the Our Work page.</p>
          <Link to="/projects" className={cn(buttonVariants({ variant: "outline", size: "sm" }), "mt-4")}>
            Manage projects
          </Link>
        </Card>
        <Card>
          <CardTitle>Studio settings</CardTitle>
          <p className="mt-2 text-sm text-muted-foreground">Email, phone, address and footer note.</p>
          <Link to="/settings" className={cn(buttonVariants({ variant: "outline", size: "sm" }), "mt-4")}>
            Edit settings
          </Link>
        </Card>
      </div>

      <PublishCard />

      <Card className="mt-4">
        <CardTitle>API status</CardTitle>
        <div className="mt-3 text-sm">
          {health.status === "loading" && <span>Checking API…</span>}
          {health.status === "ok" && (
            <span className="text-green-700">
              Connected · {health.data.service} · {health.data.environment}
            </span>
          )}
          {health.status === "error" && <span className="text-destructive">Unavailable: {health.message}</span>}
        </div>
      </Card>
    </div>
  );
}
