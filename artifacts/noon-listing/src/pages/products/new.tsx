import { useState } from "react";
import { useLocation } from "wouter";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";
import { 
  useCreateProduct, 
  useGenerateListing,
  getGetDashboardStatsQueryKey,
  getListProductsQueryKey
} from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { ObjectUploader } from "@workspace/object-storage-web";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { 
  Form, 
  FormControl, 
  FormDescription, 
  FormField, 
  FormItem, 
  FormLabel, 
  FormMessage 
} from "@/components/ui/form";
import { 
  Select, 
  SelectContent, 
  SelectItem, 
  SelectTrigger, 
  SelectValue 
} from "@/components/ui/select";
import { useToast } from "@/hooks/use-toast";
import { Sparkles, ArrowLeft, ImagePlus, X } from "lucide-react";
import { Link } from "wouter";

const productSchema = z.object({
  name: z.string().min(3, "Product name must be at least 3 characters"),
  brandName: z.string().optional(),
  category: z.string().optional(),
  price: z.coerce.number().min(0).optional(),
  quantity: z.coerce.number().int().min(0).optional(),
  sku: z.string().optional(),
  condition: z.enum(["new", "used", "refurbished"]),
  features: z.string().optional(),
  specifications: z.string().optional(),
});

type ProductFormValues = z.infer<typeof productSchema>;

export default function NewProductPage() {
  const [, setLocation] = useLocation();
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [isGenerating, setIsGenerating] = useState(false);
  const [uploadedImagePaths, setUploadedImagePaths] = useState<string[]>([]);

  const createProduct = useCreateProduct();
  const generateListing = useGenerateListing();

  const handleImageUploadComplete = (result: { successful?: Array<{ response?: { body?: { objectPath?: string } } }> }) => {
    const newPaths = (result.successful ?? [])
      .map(f => f.response?.body?.objectPath)
      .filter((p): p is string => Boolean(p));
    setUploadedImagePaths(prev => [...prev, ...newPaths]);
  };

  const removeImage = (path: string) => {
    setUploadedImagePaths(prev => prev.filter(p => p !== path));
  };

  const form = useForm<ProductFormValues>({
    resolver: zodResolver(productSchema),
    defaultValues: {
      name: "",
      brandName: "",
      category: "",
      price: undefined,
      quantity: undefined,
      sku: "",
      condition: "new",
      features: "",
      specifications: "",
    },
  });

  const onSubmit = async (values: ProductFormValues) => {
    try {
      setIsGenerating(true);
      
      // 1. Create the product draft first
      const product = await createProduct.mutateAsync({
        data: { ...values, imageUrls: uploadedImagePaths }
      });
      
      // 2. Generate the AI listing content
      toast({
        title: "Generating AI Listing...",
        description: "This usually takes 10-15 seconds. Please wait.",
      });

      await generateListing.mutateAsync({
        data: {
          productId: product.id,
          name: values.name,
          brandName: values.brandName,
          category: values.category,
          features: values.features,
          specifications: values.specifications,
          condition: values.condition,
        }
      });

      // 3. Invalidate caches and redirect to preview
      queryClient.invalidateQueries({ queryKey: getListProductsQueryKey() });
      queryClient.invalidateQueries({ queryKey: getGetDashboardStatsQueryKey() });
      
      toast({
        title: "Listing generated successfully!",
        description: "Review your bilingual listing before publishing.",
      });
      
      setLocation(`/products/${product.id}`);

    } catch (error: any) {
      toast({
        title: "Generation failed",
        description: error.message || "An error occurred while generating the listing.",
        variant: "destructive",
      });
    } finally {
      setIsGenerating(false);
    }
  };

  return (
    <div className="max-w-4xl mx-auto space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-500">
      <div className="flex items-center gap-4">
        <Link href="/products">
          <Button variant="ghost" size="icon" className="rounded-full">
            <ArrowLeft className="h-5 w-5" />
          </Button>
        </Link>
        <div>
          <h1 className="text-3xl font-bold text-foreground tracking-tight">Create Listing</h1>
          <p className="text-muted-foreground mt-1">Provide details and let AI write the perfect Noon listing in English and Arabic.</p>
        </div>
      </div>

      <Form {...form}>
        <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-8">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div className="md:col-span-2 space-y-6">
              <Card className="shadow-sm">
                <CardHeader>
                  <CardTitle>Product Images</CardTitle>
                  <CardDescription>Upload product photos to attach to this listing.</CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                  <ObjectUploader
                    maxNumberOfFiles={5}
                    maxFileSize={10 * 1024 * 1024}
                    onGetUploadParameters={async (file) => {
                      const res = await fetch("/api/storage/uploads/request-url", {
                        method: "POST",
                        headers: { "Content-Type": "application/json" },
                        body: JSON.stringify({ name: file.name, size: file.size, contentType: file.type }),
                      });
                      const json = await res.json();
                      return { method: "PUT", url: json.uploadURL, headers: { "Content-Type": file.type } };
                    }}
                    onComplete={handleImageUploadComplete}
                  >
                    <div className="flex items-center gap-2 border-2 border-dashed border-border hover:border-primary/40 rounded-lg p-4 cursor-pointer transition-colors">
                      <ImagePlus className="h-5 w-5 text-muted-foreground" />
                      <span className="text-sm text-muted-foreground">Click to upload images (up to 5, 10 MB each)</span>
                    </div>
                  </ObjectUploader>
                  {uploadedImagePaths.length > 0 && (
                    <div className="flex flex-wrap gap-2 mt-2">
                      {uploadedImagePaths.map((path) => (
                        <div key={path} className="relative group">
                          <img
                            src={`/api/storage/objects/${path.replace(/^\/objects\//, "")}`}
                            alt="product"
                            className="h-16 w-16 object-cover rounded-md border border-border"
                          />
                          <button
                            type="button"
                            onClick={() => removeImage(path)}
                            className="absolute -top-1.5 -right-1.5 bg-destructive text-destructive-foreground rounded-full p-0.5 opacity-0 group-hover:opacity-100 transition-opacity"
                          >
                            <X className="h-3 w-3" />
                          </button>
                        </div>
                      ))}
                    </div>
                  )}
                </CardContent>
              </Card>

              <Card className="shadow-sm">
                <CardHeader>
                  <CardTitle>Basic Information</CardTitle>
                  <CardDescription>Essential details for the AI to understand your product.</CardDescription>
                </CardHeader>
                <CardContent className="space-y-6">
                  <FormField
                    control={form.control}
                    name="name"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Product Name / Title Idea <span className="text-destructive">*</span></FormLabel>
                        <FormControl>
                          <Input placeholder="e.g. Wireless Bluetooth Noise Cancelling Headphones" {...field} />
                        </FormControl>
                        <FormDescription>Be specific for better AI results.</FormDescription>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <FormField
                      control={form.control}
                      name="brandName"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Brand</FormLabel>
                          <FormControl>
                            <Input placeholder="e.g. Sony" {...field} />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                    <FormField
                      control={form.control}
                      name="category"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Category</FormLabel>
                          <FormControl>
                            <Input placeholder="e.g. Electronics > Audio" {...field} />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                    <FormField
                      control={form.control}
                      name="sku"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>SKU</FormLabel>
                          <FormControl>
                            <Input placeholder="Internal code" {...field} />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                    <FormField
                      control={form.control}
                      name="price"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Price</FormLabel>
                          <FormControl>
                            <Input type="number" step="0.01" placeholder="0.00" {...field} />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                    <FormField
                      control={form.control}
                      name="quantity"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Quantity</FormLabel>
                          <FormControl>
                            <Input type="number" placeholder="0" {...field} />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                  </div>

                  <FormField
                    control={form.control}
                    name="condition"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Condition <span className="text-destructive">*</span></FormLabel>
                        <Select onValueChange={field.onChange} defaultValue={field.value}>
                          <FormControl>
                            <SelectTrigger>
                              <SelectValue placeholder="Select condition" />
                            </SelectTrigger>
                          </FormControl>
                          <SelectContent>
                            <SelectItem value="new">New</SelectItem>
                            <SelectItem value="used">Used</SelectItem>
                            <SelectItem value="refurbished">Refurbished</SelectItem>
                          </SelectContent>
                        </Select>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                </CardContent>
              </Card>

              <Card className="shadow-sm">
                <CardHeader>
                  <CardTitle>AI Content Generation Context</CardTitle>
                  <CardDescription>Provide bullet points of features or raw specs. The AI will transform this into polished marketing copy.</CardDescription>
                </CardHeader>
                <CardContent className="space-y-6">
                  <FormField
                    control={form.control}
                    name="features"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Key Features / Selling Points</FormLabel>
                        <FormControl>
                          <Textarea 
                            placeholder="- 40 hours battery life&#10;- Active noise cancellation&#10;- Fast charging" 
                            className="min-h-[120px]" 
                            {...field} 
                          />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  <FormField
                    control={form.control}
                    name="specifications"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Technical Specifications</FormLabel>
                        <FormControl>
                          <Textarea 
                            placeholder="Weight: 250g&#10;Bluetooth: 5.2&#10;Drivers: 40mm" 
                            className="min-h-[120px]" 
                            {...field} 
                          />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                </CardContent>
              </Card>
            </div>

            <div className="space-y-6">
              <Card className="bg-primary/5 border-primary/20 shadow-sm sticky top-24">
                <CardContent className="p-6 text-center space-y-6">
                  <div className="h-16 w-16 bg-accent/20 rounded-2xl mx-auto flex items-center justify-center">
                    <Sparkles className="h-8 w-8 text-accent" />
                  </div>
                  <div>
                    <h3 className="font-bold text-lg mb-2">Ready to generate?</h3>
                    <p className="text-sm text-muted-foreground">
                      Our AI will analyze your inputs to generate highly-converting titles, descriptions, and bullet points in both English and Arabic.
                    </p>
                  </div>
                  <Button 
                    type="submit" 
                    className="w-full h-12 text-base font-bold bg-accent hover:bg-accent/90 text-accent-foreground shadow-lg shadow-accent/20 transition-all active:scale-95"
                    disabled={isGenerating}
                  >
                    {isGenerating ? (
                      <span className="flex items-center">
                        <Sparkles className="mr-2 h-5 w-5 animate-pulse" /> Generating...
                      </span>
                    ) : (
                      <span className="flex items-center">
                        <Sparkles className="mr-2 h-5 w-5" /> Generate AI Listing
                      </span>
                    )}
                  </Button>
                </CardContent>
              </Card>
            </div>
          </div>
        </form>
      </Form>
    </div>
  );
}
