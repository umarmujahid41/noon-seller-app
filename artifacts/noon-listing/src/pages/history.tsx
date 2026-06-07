import { useState } from "react";
import { Link } from "wouter";
import { 
  useListProducts, 
  getListProductsQueryKey,
} from "@workspace/api-client-react";
import { 
  Table, 
  TableBody, 
  TableCell, 
  TableHead, 
  TableHeader, 
  TableRow 
} from "@/components/ui/table";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Eye, ExternalLink } from "lucide-react";
import { format } from "date-fns";

export default function HistoryPage() {
  const { data, isLoading } = useListProducts({ limit: 100 });

  // Only show submitted/live/rejected items for history
  const historyProducts = data?.products?.filter(
    p => p.status === 'submitted' || p.status === 'live' || p.status === 'rejected'
  ) || [];

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'live': return <Badge className="bg-green-500">Live</Badge>;
      case 'submitted': return <Badge className="bg-blue-500">Submitted</Badge>;
      case 'rejected': return <Badge variant="destructive">Rejected</Badge>;
      default: return <Badge variant="outline">{status}</Badge>;
    }
  };

  return (
    <div className="space-y-6 animate-in fade-in duration-500">
      <div>
        <h1 className="text-3xl font-bold text-foreground tracking-tight">Upload History</h1>
        <p className="text-muted-foreground mt-1">Log of all your submissions to Noon.</p>
      </div>

      <div className="bg-card border border-border rounded-xl shadow-sm overflow-hidden flex flex-col">
        <div className="overflow-x-auto">
          <Table>
            <TableHeader className="bg-muted/50">
              <TableRow>
                <TableHead>Product Name</TableHead>
                <TableHead>Upload Date</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Noon Product ID</TableHead>
                <TableHead className="text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {isLoading ? (
                Array.from({ length: 5 }).map((_, i) => (
                  <TableRow key={i}>
                    <TableCell><Skeleton className="h-5 w-48" /></TableCell>
                    <TableCell><Skeleton className="h-4 w-24" /></TableCell>
                    <TableCell><Skeleton className="h-6 w-16 rounded-full" /></TableCell>
                    <TableCell><Skeleton className="h-4 w-32" /></TableCell>
                    <TableCell><Skeleton className="h-8 w-16 ml-auto" /></TableCell>
                  </TableRow>
                ))
              ) : historyProducts.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={5} className="text-center py-12 text-muted-foreground">
                    No upload history found. Submit a listing to Noon to see it here.
                  </TableCell>
                </TableRow>
              ) : (
                historyProducts.map((product) => (
                  <TableRow key={product.id}>
                    <TableCell className="font-medium text-foreground">{product.name}</TableCell>
                    <TableCell className="text-muted-foreground text-sm">
                      {product.uploadedAt ? format(new Date(product.uploadedAt), 'MMM d, yyyy HH:mm') : "-"}
                    </TableCell>
                    <TableCell>{getStatusBadge(product.status)}</TableCell>
                    <TableCell className="font-mono text-xs">
                      {product.noonProductId || <span className="text-muted-foreground italic">Pending</span>}
                    </TableCell>
                    <TableCell className="text-right">
                      <div className="flex justify-end gap-2">
                        <Link href={`/products/${product.id}`}>
                          <Button variant="ghost" size="sm">
                            <Eye className="h-4 w-4 mr-1" /> View
                          </Button>
                        </Link>
                      </div>
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </div>
      </div>
    </div>
  );
}
