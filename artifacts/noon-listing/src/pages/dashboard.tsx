import { Link } from "wouter";
import { useGetDashboardStats, getGetDashboardStatsQueryKey } from "@workspace/api-client-react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { Progress } from "@/components/ui/progress";
import { 
  Package, 
  CheckCircle2, 
  Clock, 
  XCircle, 
  Zap,
  Plus,
  Settings,
  Upload
} from "lucide-react";

export default function DashboardPage() {
  const { data: stats, isLoading, isError } = useGetDashboardStats();

  if (isLoading) {
    return (
      <div className="space-y-6">
        <div>
          <Skeleton className="h-8 w-48 mb-2" />
          <Skeleton className="h-4 w-64" />
        </div>
        <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-4">
          {[1, 2, 3, 4].map(i => (
            <Skeleton key={i} className="h-32 w-full rounded-xl" />
          ))}
        </div>
      </div>
    );
  }

  if (isError || !stats) {
    return (
      <div className="p-6 bg-destructive/10 text-destructive rounded-xl border border-destructive/20">
        <h3 className="font-bold">Error loading dashboard</h3>
        <p className="text-sm">Could not retrieve dashboard statistics.</p>
      </div>
    );
  }

  const generationPercent = Math.min(100, (stats.dailyGenerationsUsed / stats.dailyGenerationsLimit) * 100);
  const uploadPercent = Math.min(100, (stats.dailyUploadsUsed / stats.dailyUploadsLimit) * 100);

  return (
    <div className="space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-500">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold text-foreground tracking-tight">Dashboard</h1>
          <p className="text-muted-foreground mt-1">Overview of your listings and account usage.</p>
        </div>
        <div className="flex items-center gap-3">
          <Link href="/products/new">
            <Button className="bg-accent hover:bg-accent/90 text-accent-foreground shadow-sm">
              <Plus className="mr-2 h-4 w-4" /> New Listing
            </Button>
          </Link>
        </div>
      </div>

      {!stats.storeConnected && (
        <div className="bg-primary/5 border border-primary/20 p-4 rounded-xl flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-primary/10 rounded-full text-primary">
              <Settings className="h-5 w-5" />
            </div>
            <div>
              <h4 className="font-semibold text-foreground">Connect your Noon Store</h4>
              <p className="text-sm text-muted-foreground">You need to connect your Noon seller account to publish listings.</p>
            </div>
          </div>
          <Link href="/settings">
            <Button variant="outline" size="sm">Connect Now</Button>
          </Link>
        </div>
      )}

      {/* Stats Overview */}
      <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-4">
        <Card className="shadow-sm">
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">Total Listings</CardTitle>
            <Package className="h-4 w-4 text-primary" />
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-bold text-foreground">{stats.totalProducts}</div>
          </CardContent>
        </Card>
        <Card className="shadow-sm">
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">Live on Noon</CardTitle>
            <CheckCircle2 className="h-4 w-4 text-green-500" />
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-bold text-foreground">{stats.liveProducts}</div>
          </CardContent>
        </Card>
        <Card className="shadow-sm">
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">Pending / Draft</CardTitle>
            <Clock className="h-4 w-4 text-orange-500" />
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-bold text-foreground">{stats.pendingProducts + stats.draftProducts}</div>
            <p className="text-xs text-muted-foreground mt-1">
              {stats.pendingProducts} pending, {stats.draftProducts} draft
            </p>
          </CardContent>
        </Card>
        <Card className="shadow-sm">
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">Rejected</CardTitle>
            <XCircle className="h-4 w-4 text-destructive" />
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-bold text-foreground">{stats.rejectedProducts}</div>
          </CardContent>
        </Card>
      </div>

      {/* Usage Section */}
      <div className="grid gap-6 md:grid-cols-2">
        <Card className="shadow-sm">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Zap className="h-5 w-5 text-accent" />
              AI Generations
            </CardTitle>
            <CardDescription>Daily quota for AI listing generation</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex justify-between text-sm font-medium">
              <span>{stats.dailyGenerationsUsed} used</span>
              <span className="text-muted-foreground">{stats.dailyGenerationsLimit === -1 ? 'Unlimited' : `${stats.dailyGenerationsLimit} total`}</span>
            </div>
            <Progress value={stats.dailyGenerationsLimit === -1 ? 0 : generationPercent} className="h-2 bg-muted" />
          </CardContent>
        </Card>
        
        <Card className="shadow-sm">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Upload className="h-5 w-5 text-primary" />
              Noon Uploads
            </CardTitle>
            <CardDescription>Daily quota for direct store uploads</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex justify-between text-sm font-medium">
              <span>{stats.dailyUploadsUsed} used</span>
              <span className="text-muted-foreground">{stats.dailyUploadsLimit === -1 ? 'Unlimited' : `${stats.dailyUploadsLimit} total`}</span>
            </div>
            <Progress value={stats.dailyUploadsLimit === -1 ? 0 : uploadPercent} className="h-2 bg-muted" />
          </CardContent>
        </Card>
      </div>

    </div>
  );
}
