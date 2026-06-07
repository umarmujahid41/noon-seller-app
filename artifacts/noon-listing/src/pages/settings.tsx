import { useGetMe, useGetNoonStore, useConnectNoonStore, useVerifyNoonStore, useDisconnectNoonStore } from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle, CardDescription, CardFooter } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";
import { useToast } from "@/hooks/use-toast";
import { CheckCircle2, AlertCircle, Store, ShieldCheck, CreditCard, Plug, Unplug } from "lucide-react";
import { Badge } from "@/components/ui/badge";

const storeSchema = z.object({
  storeName: z.string().min(1, "Store name is required"),
  apiKey: z.string().min(10, "Valid API key is required"),
});

export default function SettingsPage() {
  const { data: user } = useGetMe();
  const { data: store, isLoading: storeLoading } = useGetNoonStore();
  const connectStore = useConnectNoonStore();
  const verifyStore = useVerifyNoonStore();
  const disconnectStore = useDisconnectNoonStore();
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const form = useForm<z.infer<typeof storeSchema>>({
    resolver: zodResolver(storeSchema),
    defaultValues: {
      storeName: "",
      apiKey: "",
    },
  });

  const onSubmit = (values: z.infer<typeof storeSchema>) => {
    connectStore.mutate({ data: values }, {
      onSuccess: () => {
        toast({ title: "Store connected successfully" });
        queryClient.invalidateQueries({ queryKey: ["/api/noon-stores"] });
        form.reset();
      },
      onError: (err: any) => {
        toast({ title: "Connection failed", description: err.message, variant: "destructive" });
      }
    });
  };

  const handleVerify = () => {
    verifyStore.mutate(undefined, {
      onSuccess: (res) => {
        if (res.verified) {
          toast({ title: "Verification successful", description: "API key is valid." });
        } else {
          toast({ title: "Verification failed", description: res.message, variant: "destructive" });
        }
        queryClient.invalidateQueries({ queryKey: ["/api/noon-stores"] });
      },
      onError: () => {
        toast({ title: "Verification failed", description: "Could not connect to Noon API.", variant: "destructive" });
      }
    });
  };

  const handleDisconnect = () => {
    if (confirm("Are you sure you want to disconnect your Noon store? You won't be able to upload listings.")) {
      disconnectStore.mutate(undefined, {
        onSuccess: () => {
          toast({ title: "Store disconnected" });
          queryClient.invalidateQueries({ queryKey: ["/api/noon-stores"] });
        }
      });
    }
  };

  return (
    <div className="max-w-4xl mx-auto space-y-8 animate-in fade-in duration-500">
      <div>
        <h1 className="text-3xl font-bold text-foreground tracking-tight">Settings</h1>
        <p className="text-muted-foreground mt-1">Manage your store connection and subscription.</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
        <div className="space-y-6">
          <Card className="shadow-sm border-primary/20">
            <CardHeader className="bg-muted/30 border-b border-border">
              <CardTitle className="flex items-center gap-2">
                <Store className="h-5 w-5 text-primary" />
                Noon Store Connection
              </CardTitle>
              <CardDescription>Connect your Noon Seller API to publish directly.</CardDescription>
            </CardHeader>
            <CardContent className="pt-6">
              {storeLoading ? (
                <div className="space-y-4">
                  <div className="h-10 bg-muted rounded animate-pulse"></div>
                  <div className="h-10 bg-muted rounded animate-pulse"></div>
                </div>
              ) : store ? (
                <div className="space-y-4">
                  <div className="p-4 border border-border rounded-lg bg-card">
                    <div className="flex justify-between items-start mb-4">
                      <div>
                        <p className="font-semibold">{store.storeName || "Connected Store"}</p>
                        <p className="text-sm text-muted-foreground font-mono mt-1">API Key: {store.apiKey}</p>
                      </div>
                      {store.isVerified ? (
                        <Badge className="bg-green-500/10 text-green-700 border-green-500/20"><CheckCircle2 className="w-3 h-3 mr-1"/> Verified</Badge>
                      ) : (
                        <Badge variant="outline" className="text-orange-600 border-orange-200 bg-orange-50"><AlertCircle className="w-3 h-3 mr-1"/> Unverified</Badge>
                      )}
                    </div>
                    <div className="flex gap-2">
                      <Button variant="outline" size="sm" onClick={handleVerify} disabled={verifyStore.isPending}>
                        <ShieldCheck className="h-4 w-4 mr-2" /> 
                        {verifyStore.isPending ? "Verifying..." : "Verify Connection"}
                      </Button>
                      <Button variant="destructive" size="sm" onClick={handleDisconnect} disabled={disconnectStore.isPending}>
                        <Unplug className="h-4 w-4 mr-2" /> Disconnect
                      </Button>
                    </div>
                  </div>
                </div>
              ) : (
                <Form {...form}>
                  <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
                    <FormField
                      control={form.control}
                      name="storeName"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Store Name</FormLabel>
                          <FormControl>
                            <Input placeholder="My Awesome Store" {...field} />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                    <FormField
                      control={form.control}
                      name="apiKey"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Noon API Key</FormLabel>
                          <FormControl>
                            <Input type="password" placeholder="Paste your API key here" {...field} />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                    <Button type="submit" className="w-full bg-primary hover:bg-primary/90" disabled={connectStore.isPending}>
                      <Plug className="h-4 w-4 mr-2" />
                      {connectStore.isPending ? "Connecting..." : "Connect Store"}
                    </Button>
                  </form>
                </Form>
              )}
            </CardContent>
          </Card>
        </div>

        <div className="space-y-6">
          <Card className="shadow-sm">
            <CardHeader className="bg-muted/30 border-b border-border">
              <CardTitle className="flex items-center gap-2">
                <CreditCard className="h-5 w-5 text-accent" />
                Subscription Plan
              </CardTitle>
              <CardDescription>Manage your billing and usage limits.</CardDescription>
            </CardHeader>
            <CardContent className="pt-6">
              <div className="p-6 border border-primary/20 bg-primary/5 rounded-xl text-center">
                <h3 className="text-2xl font-bold capitalize text-primary mb-2">
                  {user?.subscriptionPlan || "Free"} Plan
                </h3>
                <p className="text-sm text-muted-foreground mb-6">
                  {user?.subscriptionPlan === 'free' ? '3 AI generations / 3 uploads per day' : 
                   user?.subscriptionPlan === 'starter' ? 'Unlimited AI / 20 uploads per day' : 
                   'Unlimited everything'}
                </p>
                {user?.subscriptionPlan !== 'pro' && (
                  <Button className="w-full bg-accent hover:bg-accent/90 text-accent-foreground">
                    Upgrade Plan
                  </Button>
                )}
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
