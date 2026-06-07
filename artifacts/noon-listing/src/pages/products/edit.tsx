import { useEffect } from "react";
import { useParams, Link, useLocation } from "wouter";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";
import { 
  useGetProduct, 
  getGetProductQueryKey,
  useUpdateProduct,
  getListProductsQueryKey
} from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { 
  Form, FormControl, FormField, FormItem, FormLabel, FormMessage 
} from "@/components/ui/form";
import { 
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue 
} from "@/components/ui/select";
import { useToast } from "@/hooks/use-toast";
import { ArrowLeft, Save } from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";

const editProductSchema = z.object({
  name: z.string().min(3),
  brandName: z.string().optional(),
  category: z.string().optional(),
  price: z.coerce.number().min(0).optional(),
  quantity: z.coerce.number().int().min(0).optional(),
  sku: z.string().optional(),
  condition: z.enum(["new", "used", "refurbished"]),
  features: z.string().optional(),
  specifications: z.string().optional(),
  titleEn: z.string().optional(),
  descriptionEn: z.string().optional(),
  bulletPointsEn: z.string().optional(),
  titleAr: z.string().optional(),
  descriptionAr: z.string().optional(),
  bulletPointsAr: z.string().optional(),
});

type EditFormValues = z.infer<typeof editProductSchema>;

export default function EditProductPage() {
  const params = useParams();
  const id = Number(params.id);
  const [, setLocation] = useLocation();
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const { data: product, isLoading } = useGetProduct(id, {
    query: { enabled: !!id, queryKey: getGetProductQueryKey(id) }
  });

  const updateProduct = useUpdateProduct();

  const form = useForm<EditFormValues>({
    resolver: zodResolver(editProductSchema),
    defaultValues: {
      name: "",
      brandName: "",
      category: "",
      sku: "",
      condition: "new",
      features: "",
      specifications: "",
      titleEn: "",
      descriptionEn: "",
      bulletPointsEn: "",
      titleAr: "",
      descriptionAr: "",
      bulletPointsAr: "",
    },
  });

  useEffect(() => {
    if (product) {
      form.reset({
        name: product.name,
        brandName: product.brandName || "",
        category: product.category || "",
        price: product.price || undefined,
        quantity: product.quantity || undefined,
        sku: product.sku || "",
        condition: product.condition as any,
        features: product.features || "",
        specifications: product.specifications || "",
        titleEn: product.titleEn || "",
        descriptionEn: product.descriptionEn || "",
        bulletPointsEn: product.bulletPointsEn || "",
        titleAr: product.titleAr || "",
        descriptionAr: product.descriptionAr || "",
        bulletPointsAr: product.bulletPointsAr || "",
      });
    }
  }, [product, form]);

  const onSubmit = (values: EditFormValues) => {
    updateProduct.mutate({ id, data: values }, {
      onSuccess: () => {
        toast({ title: "Product updated successfully" });
        queryClient.invalidateQueries({ queryKey: getGetProductQueryKey(id) });
        queryClient.invalidateQueries({ queryKey: getListProductsQueryKey() });
        setLocation(`/products/${id}`);
      },
      onError: () => {
        toast({ title: "Update failed", variant: "destructive" });
      }
    });
  };

  if (isLoading) {
    return <div className="p-8"><Skeleton className="h-96 w-full" /></div>;
  }

  return (
    <div className="max-w-5xl mx-auto space-y-6 animate-in fade-in duration-500">
      <div className="flex items-center gap-4">
        <Link href={`/products/${id}`}>
          <Button variant="ghost" size="icon" className="rounded-full">
            <ArrowLeft className="h-5 w-5" />
          </Button>
        </Link>
        <div>
          <h1 className="text-3xl font-bold text-foreground tracking-tight">Edit Listing</h1>
          <p className="text-muted-foreground mt-1">Manual tweaks before publishing.</p>
        </div>
      </div>

      <Form {...form}>
        <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-8">
          <Card>
            <CardHeader><CardTitle>Generated Content (English)</CardTitle></CardHeader>
            <CardContent className="space-y-4">
              <FormField control={form.control} name="titleEn" render={({ field }) => (
                <FormItem><FormLabel>Title</FormLabel><FormControl><Input {...field} /></FormControl><FormMessage /></FormItem>
              )} />
              <FormField control={form.control} name="descriptionEn" render={({ field }) => (
                <FormItem><FormLabel>Description</FormLabel><FormControl><Textarea className="min-h-[150px]" {...field} /></FormControl><FormMessage /></FormItem>
              )} />
              <FormField control={form.control} name="bulletPointsEn" render={({ field }) => (
                <FormItem><FormLabel>Bullet Points</FormLabel><FormControl><Textarea className="min-h-[100px]" {...field} /></FormControl><FormMessage /></FormItem>
              )} />
            </CardContent>
          </Card>

          <Card>
            <CardHeader><CardTitle>Generated Content (Arabic)</CardTitle></CardHeader>
            <CardContent className="space-y-4" dir="rtl">
              <FormField control={form.control} name="titleAr" render={({ field }) => (
                <FormItem><FormLabel dir="ltr">Title</FormLabel><FormControl><Input className="font-arabic" {...field} /></FormControl><FormMessage /></FormItem>
              )} />
              <FormField control={form.control} name="descriptionAr" render={({ field }) => (
                <FormItem><FormLabel dir="ltr">Description</FormLabel><FormControl><Textarea className="min-h-[150px] font-arabic" {...field} /></FormControl><FormMessage /></FormItem>
              )} />
              <FormField control={form.control} name="bulletPointsAr" render={({ field }) => (
                <FormItem><FormLabel dir="ltr">Bullet Points</FormLabel><FormControl><Textarea className="min-h-[100px] font-arabic" {...field} /></FormControl><FormMessage /></FormItem>
              )} />
            </CardContent>
          </Card>

          <div className="flex justify-end gap-4">
            <Link href={`/products/${id}`}><Button variant="outline" type="button">Cancel</Button></Link>
            <Button type="submit" disabled={updateProduct.isPending} className="bg-primary hover:bg-primary/90">
              <Save className="h-4 w-4 mr-2" /> Save Changes
            </Button>
          </div>
        </form>
      </Form>
    </div>
  );
}
