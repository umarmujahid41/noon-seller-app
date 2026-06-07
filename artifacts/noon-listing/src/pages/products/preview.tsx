import { useParams, Link, useLocation } from "wouter";
import { 
  useGetProduct, 
  getGetProductQueryKey,
  useUpdateProduct,
  useUploadToNoon,
  useGenerateListing
} from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useToast } from "@/hooks/use-toast";
import { 
  ArrowLeft, 
  UploadCloud, 
  Edit, 
  RefreshCw,
  CheckCircle2,
  AlertCircle
} from "lucide-react";

export default function PreviewProductPage() {
  const params = useParams();
  const id = Number(params.id);
  const [, setLocation] = useLocation();
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const { data: product, isLoading, isError } = useGetProduct(id, {
    query: { enabled: !!id, queryKey: getGetProductQueryKey(id) }
  });

  const uploadToNoon = useUploadToNoon();
  const updateProduct = useUpdateProduct();
  const generateListing = useGenerateListing();

  const handleUpload = () => {
    if (!product) return;
    
    toast({
      title: "Uploading to Noon...",
      description: "Pushing listing to your connected store.",
    });

    uploadToNoon.mutate({ id }, {
      onSuccess: (res) => {
        toast({
          title: "Upload Successful!",
          description: "Your product has been submitted to Noon.",
        });
        queryClient.invalidateQueries({ queryKey: getGetProductQueryKey(id) });
      },
      onError: (err: any) => {
        toast({
          title: "Upload Failed",
          description: err.message || "Failed to push to Noon. Check your store connection.",
          variant: "destructive"
        });
      }
    });
  };

  const handleRegenerate = () => {
    if (!product) return;
    
    if (confirm("This will overwrite the current AI content. Are you sure?")) {
      toast({
        title: "Regenerating Content...",
        description: "Creating new AI variations.",
      });

      generateListing.mutate({
        data: {
          productId: product.id,
          name: product.name,
          brandName: product.brandName || undefined,
          category: product.category || undefined,
          features: product.features || undefined,
          specifications: product.specifications || undefined,
          condition: product.condition,
        }
      }, {
        onSuccess: () => {
          toast({
            title: "Content Regenerated",
            description: "New English and Arabic content is ready.",
          });
          queryClient.invalidateQueries({ queryKey: getGetProductQueryKey(id) });
        },
        onError: () => {
          toast({
            title: "Generation Failed",
            description: "Could not regenerate content.",
            variant: "destructive"
          });
        }
      });
    }
  };

  if (isLoading) {
    return (
      <div className="space-y-6">
        <div className="flex justify-between">
          <Skeleton className="h-10 w-48" />
          <Skeleton className="h-10 w-32" />
        </div>
        <Skeleton className="h-[600px] w-full rounded-xl" />
      </div>
    );
  }

  if (isError || !product) {
    return (
      <div className="p-6 bg-destructive/10 text-destructive rounded-xl">
        <h3 className="font-bold">Product not found</h3>
        <p>This product may have been deleted or doesn't exist.</p>
        <Link href="/products"><Button className="mt-4" variant="outline">Go Back</Button></Link>
      </div>
    );
  }

  const isUploadable = product.status === "draft" || product.status === "rejected";

  return (
    <div className="max-w-6xl mx-auto space-y-6 animate-in fade-in duration-500">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <Link href="/products">
            <Button variant="ghost" size="icon" className="rounded-full">
              <ArrowLeft className="h-5 w-5" />
            </Button>
          </Link>
          <div>
            <div className="flex items-center gap-3">
              <h1 className="text-3xl font-bold text-foreground tracking-tight line-clamp-1">{product.name}</h1>
              {product.status === "live" && <Badge className="bg-green-500">Live</Badge>}
              {product.status === "submitted" && <Badge className="bg-blue-500">Submitted</Badge>}
              {product.status === "draft" && <Badge variant="outline">Draft</Badge>}
            </div>
            <p className="text-muted-foreground mt-1 font-mono text-sm">SKU: {product.sku || "N/A"}</p>
          </div>
        </div>
        
        <div className="flex items-center gap-3">
          <Button 
            variant="outline" 
            onClick={handleRegenerate}
            disabled={generateListing.isPending || !isUploadable}
          >
            <RefreshCw className={`mr-2 h-4 w-4 ${generateListing.isPending ? 'animate-spin' : ''}`} />
            Regenerate
          </Button>
          <Link href={`/products/${id}/edit`}>
            <Button variant="outline">
              <Edit className="mr-2 h-4 w-4" /> Edit
            </Button>
          </Link>
          <Button 
            onClick={handleUpload}
            disabled={!isUploadable || uploadToNoon.isPending}
            className="bg-primary hover:bg-primary/90 text-primary-foreground shadow-md"
          >
            <UploadCloud className="mr-2 h-4 w-4" />
            {uploadToNoon.isPending ? "Uploading..." : "Publish to Noon"}
          </Button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 space-y-6">
          <Card className="shadow-sm overflow-hidden">
            <div className="bg-muted border-b border-border px-6 py-3">
              <Tabs defaultValue="english" className="w-full">
                <TabsList className="grid w-full max-w-sm grid-cols-2">
                  <TabsTrigger value="english">English Listing</TabsTrigger>
                  <TabsTrigger value="arabic">Arabic Listing</TabsTrigger>
                </TabsList>
                
                <div className="mt-6">
                  <TabsContent value="english" className="space-y-6 m-0 focus-visible:outline-none">
                    <div>
                      <h4 className="text-xs font-bold uppercase tracking-wider text-muted-foreground mb-2">Title</h4>
                      <p className="text-lg font-medium bg-background p-4 rounded-lg border border-border">
                        {product.titleEn || "No English title generated."}
                      </p>
                    </div>
                    <div>
                      <h4 className="text-xs font-bold uppercase tracking-wider text-muted-foreground mb-2">Description</h4>
                      <div className="bg-background p-4 rounded-lg border border-border whitespace-pre-wrap text-sm leading-relaxed">
                        {product.descriptionEn || "No English description generated."}
                      </div>
                    </div>
                    <div>
                      <h4 className="text-xs font-bold uppercase tracking-wider text-muted-foreground mb-2">Bullet Points</h4>
                      <div className="bg-background p-4 rounded-lg border border-border whitespace-pre-wrap text-sm leading-relaxed">
                        {product.bulletPointsEn || "No bullet points generated."}
                      </div>
                    </div>
                  </TabsContent>
                  
                  <TabsContent value="arabic" className="space-y-6 m-0 focus-visible:outline-none" dir="rtl">
                    <div>
                      <h4 className="text-xs font-bold uppercase tracking-wider text-muted-foreground mb-2" dir="ltr">Title (Arabic)</h4>
                      <p className="text-lg font-medium bg-background p-4 rounded-lg border border-border font-arabic">
                        {product.titleAr || "No Arabic title generated."}
                      </p>
                    </div>
                    <div>
                      <h4 className="text-xs font-bold uppercase tracking-wider text-muted-foreground mb-2" dir="ltr">Description (Arabic)</h4>
                      <div className="bg-background p-4 rounded-lg border border-border whitespace-pre-wrap text-sm leading-relaxed font-arabic">
                        {product.descriptionAr || "No Arabic description generated."}
                      </div>
                    </div>
                    <div>
                      <h4 className="text-xs font-bold uppercase tracking-wider text-muted-foreground mb-2" dir="ltr">Bullet Points (Arabic)</h4>
                      <div className="bg-background p-4 rounded-lg border border-border whitespace-pre-wrap text-sm leading-relaxed font-arabic">
                        {product.bulletPointsAr || "No bullet points generated."}
                      </div>
                    </div>
                  </TabsContent>
                </div>
              </Tabs>
            </div>
          </Card>
        </div>

        <div className="space-y-6">
          <Card className="shadow-sm">
            <CardHeader className="pb-3 border-b border-border">
              <CardTitle className="text-lg">Listing Quality</CardTitle>
            </CardHeader>
            <CardContent className="pt-6">
              <div className="flex items-center justify-center flex-col text-center">
                <div className="relative h-32 w-32 rounded-full border-8 border-muted flex items-center justify-center mb-4">
                  <div className="absolute inset-0 rounded-full border-8 border-primary border-t-transparent -rotate-45"></div>
                  <div className="text-3xl font-extrabold text-foreground">{product.seoScore || 85}</div>
                </div>
                <h4 className="font-bold text-foreground">SEO Score</h4>
                <p className="text-sm text-muted-foreground mt-1">
                  Ready to rank on Noon search results.
                </p>
              </div>
              
              <div className="mt-8 space-y-3">
                <div className="flex items-center text-sm">
                  <CheckCircle2 className="h-4 w-4 text-green-500 mr-3 flex-shrink-0" />
                  Bilingual content generated
                </div>
                <div className="flex items-center text-sm">
                  <CheckCircle2 className="h-4 w-4 text-green-500 mr-3 flex-shrink-0" />
                  Keywords optimized
                </div>
                {product.imageUrls && product.imageUrls.length > 0 ? (
                  <div className="flex items-center text-sm">
                    <CheckCircle2 className="h-4 w-4 text-green-500 mr-3 flex-shrink-0" />
                    {product.imageUrls.length} images attached
                  </div>
                ) : (
                  <div className="flex items-center text-sm text-amber-600">
                    <AlertCircle className="h-4 w-4 mr-3 flex-shrink-0" />
                    No images attached
                  </div>
                )}
              </div>
            </CardContent>
          </Card>

          <Card className="shadow-sm">
            <CardHeader className="pb-3 border-b border-border">
              <CardTitle className="text-lg">Product Details</CardTitle>
            </CardHeader>
            <CardContent className="pt-6 space-y-4">
              <div className="flex justify-between py-1 border-b border-border/50">
                <span className="text-sm text-muted-foreground">Category</span>
                <span className="text-sm font-medium">{product.category || "-"}</span>
              </div>
              <div className="flex justify-between py-1 border-b border-border/50">
                <span className="text-sm text-muted-foreground">Brand</span>
                <span className="text-sm font-medium">{product.brandName || "-"}</span>
              </div>
              <div className="flex justify-between py-1 border-b border-border/50">
                <span className="text-sm text-muted-foreground">Condition</span>
                <span className="text-sm font-medium capitalize">{product.condition}</span>
              </div>
              <div className="flex justify-between py-1 border-b border-border/50">
                <span className="text-sm text-muted-foreground">Price</span>
                <span className="text-sm font-medium">{product.price ? `${product.price} AED` : "-"}</span>
              </div>
              <div className="flex justify-between py-1">
                <span className="text-sm text-muted-foreground">Quantity</span>
                <span className="text-sm font-medium">{product.quantity ?? "-"}</span>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
