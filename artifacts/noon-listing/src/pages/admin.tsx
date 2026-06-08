import { useState } from "react";
import { useGetAdminStats, useListAdminUsers, useUpdateAdminUser, getGetAdminStatsQueryKey, getListAdminUsersQueryKey, useGetMe } from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Users, Package, UploadCloud, Activity } from "lucide-react";
import { format } from "date-fns";
import { useToast } from "@/hooks/use-toast";

export default function AdminPage() {
  const { data: me } = useGetMe();
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const isAdmin = me?.role === 'admin';

  const { data: stats, isLoading: statsLoading } = useGetAdminStats({
    query: { queryKey: getGetAdminStatsQueryKey(), enabled: isAdmin }
  });
  const { data: usersData, isLoading: usersLoading } = useListAdminUsers(undefined, {
    query: { queryKey: getListAdminUsersQueryKey(), enabled: isAdmin }
  });

  const updateUser = useUpdateAdminUser();
  const [updatingId, setUpdatingId] = useState<number | null>(null);

  const handlePlanChange = async (userId: number, plan: "free" | "starter" | "pro") => {
    setUpdatingId(userId);
    try {
      await updateUser.mutateAsync({ id: userId, data: { subscriptionPlan: plan } });
      queryClient.invalidateQueries({ queryKey: getListAdminUsersQueryKey() });
      queryClient.invalidateQueries({ queryKey: getGetAdminStatsQueryKey() });
      toast({ title: "Plan updated", description: `User plan changed to ${plan}.` });
    } catch {
      toast({ title: "Failed to update plan", variant: "destructive" });
    } finally {
      setUpdatingId(null);
    }
  };

  const handleRoleChange = async (userId: number, role: "user" | "admin") => {
    setUpdatingId(userId);
    try {
      await updateUser.mutateAsync({ id: userId, data: { role } });
      queryClient.invalidateQueries({ queryKey: getListAdminUsersQueryKey() });
      toast({ title: "Role updated", description: `User role changed to ${role}.` });
    } catch {
      toast({ title: "Failed to update role", variant: "destructive" });
    } finally {
      setUpdatingId(null);
    }
  };

  if (me && me.role !== 'admin') {
    return (
      <div className="p-12 text-center">
        <h2 className="text-2xl font-bold text-destructive mb-2">Access Denied</h2>
        <p className="text-muted-foreground">You do not have permission to view this page.</p>
      </div>
    );
  }

  return (
    <div className="space-y-8 animate-in fade-in duration-500">
      <div>
        <h1 className="text-3xl font-bold text-foreground tracking-tight">Admin Console</h1>
        <p className="text-muted-foreground mt-1">Platform overview and user management.</p>
      </div>

      {statsLoading ? (
        <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-4">
          {[1, 2, 3, 4].map(i => <Skeleton key={i} className="h-32 w-full rounded-xl" />)}
        </div>
      ) : stats ? (
        <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-4">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <CardTitle className="text-sm font-medium text-muted-foreground">Total Users</CardTitle>
              <Users className="h-4 w-4 text-primary" />
            </CardHeader>
            <CardContent>
              <div className="text-3xl font-bold">{stats.totalUsers}</div>
              <p className="text-xs text-muted-foreground mt-1">
                {stats.proUsers} Pro · {stats.starterUsers} Starter · {stats.freeUsers} Free
              </p>
            </CardContent>
          </Card>
          <Card>
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <CardTitle className="text-sm font-medium text-muted-foreground">Total Products</CardTitle>
              <Package className="h-4 w-4 text-primary" />
            </CardHeader>
            <CardContent>
              <div className="text-3xl font-bold">{stats.totalProducts}</div>
            </CardContent>
          </Card>
          <Card>
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <CardTitle className="text-sm font-medium text-muted-foreground">Total Uploads</CardTitle>
              <UploadCloud className="h-4 w-4 text-primary" />
            </CardHeader>
            <CardContent>
              <div className="text-3xl font-bold">{stats.totalUploads}</div>
            </CardContent>
          </Card>
          <Card>
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <CardTitle className="text-sm font-medium text-muted-foreground">Live Listings</CardTitle>
              <Activity className="h-4 w-4 text-green-500" />
            </CardHeader>
            <CardContent>
              <div className="text-3xl font-bold">{stats.liveProducts}</div>
            </CardContent>
          </Card>
        </div>
      ) : null}

      <Card className="shadow-sm overflow-hidden">
        <CardHeader className="bg-muted/30 border-b border-border">
          <CardTitle>User Directory</CardTitle>
        </CardHeader>
        <div className="overflow-x-auto">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Email</TableHead>
                <TableHead>Plan</TableHead>
                <TableHead>Role</TableHead>
                <TableHead>Usage (Gen/Up)</TableHead>
                <TableHead>Joined</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {usersLoading ? (
                <TableRow><TableCell colSpan={5} className="text-center py-8"><Skeleton className="h-6 w-full max-w-md mx-auto" /></TableCell></TableRow>
              ) : usersData?.users.map(u => (
                <TableRow key={u.id} className={updatingId === u.id ? "opacity-50 pointer-events-none" : ""}>
                  <TableCell className="font-medium">{u.email}</TableCell>
                  <TableCell>
                    <Select
                      value={u.subscriptionPlan}
                      onValueChange={(val) => handlePlanChange(u.id, val as "free" | "starter" | "pro")}
                    >
                      <SelectTrigger className="h-7 w-28 text-xs">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="free">Free</SelectItem>
                        <SelectItem value="starter">Starter</SelectItem>
                        <SelectItem value="pro">Pro</SelectItem>
                      </SelectContent>
                    </Select>
                  </TableCell>
                  <TableCell>
                    <Select
                      value={u.role}
                      onValueChange={(val) => handleRoleChange(u.id, val as "user" | "admin")}
                    >
                      <SelectTrigger className="h-7 w-24 text-xs">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="user">User</SelectItem>
                        <SelectItem value="admin">Admin</SelectItem>
                      </SelectContent>
                    </Select>
                  </TableCell>
                  <TableCell className="text-muted-foreground text-sm">
                    {u.dailyGenerationsUsed} gen · {u.dailyUploadsUsed} up
                  </TableCell>
                  <TableCell className="text-muted-foreground text-sm">
                    {format(new Date(u.createdAt), 'MMM d, yyyy')}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      </Card>
    </div>
  );
}
