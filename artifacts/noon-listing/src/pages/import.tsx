import { useRef, useState } from "react";
import { Link } from "wouter";
import { useCreateProduct, useGenerateListing, getListProductsQueryKey, getGetDashboardStatsQueryKey } from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { useToast } from "@/hooks/use-toast";
import { Upload, Download, ArrowLeft, CheckCircle2, XCircle, Loader2, FileSpreadsheet } from "lucide-react";

const CSV_COLUMNS = ["name", "brandName", "category", "price", "quantity", "sku", "condition", "features", "specifications"] as const;
type CsvColumn = typeof CSV_COLUMNS[number];

interface CsvRow {
  name: string;
  brandName?: string;
  category?: string;
  price?: number;
  quantity?: number;
  sku?: string;
  condition: "new" | "used" | "refurbished";
  features?: string;
  specifications?: string;
}

type RowStatus = "pending" | "creating" | "generating" | "done" | "error";

interface RowResult {
  row: CsvRow;
  index: number;
  status: RowStatus;
  productId?: number;
  error?: string;
}

// Simple CSV parser that handles quoted fields containing commas/newlines
function parseCsv(text: string): string[][] {
  const rows: string[][] = [];
  let current: string[] = [];
  let field = "";
  let inQuotes = false;

  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    const next = text[i + 1];

    if (inQuotes) {
      if (ch === '"' && next === '"') { field += '"'; i++; }
      else if (ch === '"') { inQuotes = false; }
      else { field += ch; }
    } else {
      if (ch === '"') { inQuotes = true; }
      else if (ch === ',') { current.push(field.trim()); field = ""; }
      else if (ch === '\n' || (ch === '\r' && next === '\n')) {
        if (ch === '\r') i++;
        current.push(field.trim());
        if (current.some(c => c !== "")) rows.push(current);
        current = [];
        field = "";
      } else { field += ch; }
    }
  }
  current.push(field.trim());
  if (current.some(c => c !== "")) rows.push(current);
  return rows;
}

function csvToRows(text: string): { rows: CsvRow[]; errors: string[] } {
  const parsed = parseCsv(text);
  if (parsed.length < 2) return { rows: [], errors: ["CSV must have a header row and at least one data row."] };

  const header = parsed[0].map(h => h.toLowerCase().replace(/\s+/g, ""));
  const colIndex: Record<string, number> = {};
  CSV_COLUMNS.forEach(col => {
    const idx = header.findIndex(h => h === col.toLowerCase());
    colIndex[col] = idx;
  });

  if (colIndex["name"] === -1) return { rows: [], errors: ['CSV must have a "name" column.'] };

  const rows: CsvRow[] = [];
  const errors: string[] = [];

  for (let i = 1; i < parsed.length; i++) {
    const raw = parsed[i];
    const get = (col: CsvColumn) => (colIndex[col] >= 0 ? raw[colIndex[col]] ?? "" : "");
    const name = get("name");
    if (!name) { errors.push(`Row ${i}: missing name, skipped.`); continue; }

    const condRaw = get("condition").toLowerCase();
    const condition: "new" | "used" | "refurbished" =
      condRaw === "used" ? "used" : condRaw === "refurbished" ? "refurbished" : "new";

    const priceRaw = parseFloat(get("price"));
    const qtyRaw = parseInt(get("quantity"));

    rows.push({
      name,
      brandName: get("brandName") || undefined,
      category: get("category") || undefined,
      price: isNaN(priceRaw) ? undefined : priceRaw,
      quantity: isNaN(qtyRaw) ? undefined : qtyRaw,
      sku: get("sku") || undefined,
      condition,
      features: get("features") || undefined,
      specifications: get("specifications") || undefined,
    });
  }

  return { rows, errors };
}

const TEMPLATE_CSV = `name,brandName,category,price,quantity,sku,condition,features,specifications
Sony WH-1000XM5 Headphones,Sony,Electronics > Audio,349.99,50,WH1000XM5-BLK,new,"Industry-leading noise cancellation. 30-hour battery. Multipoint connection.",Weight: 250g. Bluetooth 5.2. Drivers: 30mm
Samsung Galaxy Buds2 Pro,Samsung,Electronics > Audio,179.99,100,BUDS2PRO-WHITE,new,"Intelligent ANC. Hi-Fi 24bit audio. Ergonomic design.",Weight: 5.5g per earbud. IPX7 water resistant
`;

function downloadTemplate() {
  const blob = new Blob([TEMPLATE_CSV], { type: "text/csv" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = "noon-import-template.csv";
  a.click();
  URL.revokeObjectURL(url);
}

export default function ImportPage() {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const createProduct = useCreateProduct();
  const generateListing = useGenerateListing();

  const [fileName, setFileName] = useState<string | null>(null);
  const [parsedRows, setParsedRows] = useState<CsvRow[]>([]);
  const [parseErrors, setParseErrors] = useState<string[]>([]);
  const [results, setResults] = useState<RowResult[]>([]);
  const [isRunning, setIsRunning] = useState(false);
  const [done, setDone] = useState(false);

  const doneCount = results.filter(r => r.status === "done").length;
  const errorCount = results.filter(r => r.status === "error").length;
  const progress = results.length > 0 ? Math.round(((doneCount + errorCount) / results.length) * 100) : 0;

  function handleFile(file: File) {
    setFileName(file.name);
    setParsedRows([]);
    setParseErrors([]);
    setResults([]);
    setDone(false);
    const reader = new FileReader();
    reader.onload = e => {
      const text = e.target?.result as string;
      const { rows, errors } = csvToRows(text);
      setParsedRows(rows);
      setParseErrors(errors);
      if (rows.length === 0 && errors.length > 0) {
        toast({ title: "Parse error", description: errors[0], variant: "destructive" });
      }
    };
    reader.readAsText(file);
  }

  function handleDrop(e: React.DragEvent) {
    e.preventDefault();
    const file = e.dataTransfer.files[0];
    if (file && (file.name.endsWith(".csv") || file.type === "text/csv")) handleFile(file);
  }

  async function runImport() {
    if (parsedRows.length === 0 || isRunning) return;
    setIsRunning(true);
    setDone(false);

    const initial: RowResult[] = parsedRows.map((row, index) => ({ row, index, status: "pending" }));
    setResults(initial);

    const updated = [...initial];

    for (let i = 0; i < parsedRows.length; i++) {
      const row = parsedRows[i];

      // Step 1: Create product
      updated[i] = { ...updated[i], status: "creating" };
      setResults([...updated]);

      let productId: number;
      try {
        const product = await createProduct.mutateAsync({ data: row });
        productId = product.id;
      } catch (err: any) {
        updated[i] = { ...updated[i], status: "error", error: err?.message || "Failed to create product" };
        setResults([...updated]);
        continue;
      }

      // Step 2: Generate listing
      updated[i] = { ...updated[i], status: "generating", productId };
      setResults([...updated]);

      try {
        await generateListing.mutateAsync({
          data: {
            productId,
            name: row.name,
            brandName: row.brandName,
            category: row.category,
            features: row.features,
            specifications: row.specifications,
            condition: row.condition,
          },
        });
        updated[i] = { ...updated[i], status: "done", productId };
      } catch (err: any) {
        updated[i] = { ...updated[i], status: "error", productId, error: err?.message || "Failed to generate listing" };
      }

      setResults([...updated]);
    }

    await queryClient.invalidateQueries({ queryKey: getListProductsQueryKey() });
    await queryClient.invalidateQueries({ queryKey: getGetDashboardStatsQueryKey() });
    setIsRunning(false);
    setDone(true);

    const successes = updated.filter(r => r.status === "done").length;
    const failures = updated.filter(r => r.status === "error").length;
    toast({
      title: `Import complete`,
      description: `${successes} listing${successes !== 1 ? "s" : ""} created${failures > 0 ? `, ${failures} failed` : ""}.`,
    });
  }

  const statusBadge = (status: RowStatus) => {
    if (status === "pending") return <Badge variant="outline" className="text-muted-foreground">Pending</Badge>;
    if (status === "creating") return <Badge variant="outline" className="text-blue-600 border-blue-300 animate-pulse">Creating…</Badge>;
    if (status === "generating") return <Badge variant="outline" className="text-amber-600 border-amber-300 animate-pulse">Generating AI…</Badge>;
    if (status === "done") return <Badge className="bg-green-100 text-green-800 border-green-300">Done</Badge>;
    return <Badge variant="destructive">Error</Badge>;
  };

  return (
    <div className="max-w-5xl mx-auto space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-500">
      <div className="flex items-center gap-4">
        <Link href="/products">
          <Button variant="ghost" size="icon" className="rounded-full"><ArrowLeft className="h-5 w-5" /></Button>
        </Link>
        <div>
          <h1 className="text-3xl font-bold text-foreground tracking-tight">Bulk Import</h1>
          <p className="text-muted-foreground mt-1">Upload a CSV to create AI-generated listings for multiple products at once.</p>
        </div>
      </div>

      {/* Upload area */}
      {!done && parsedRows.length === 0 && (
        <Card className="shadow-sm">
          <CardHeader>
            <div className="flex items-center justify-between">
              <div>
                <CardTitle>Upload CSV</CardTitle>
                <CardDescription>Required columns: <code className="text-xs bg-muted px-1 py-0.5 rounded">name</code>, <code className="text-xs bg-muted px-1 py-0.5 rounded">condition</code>. All others optional.</CardDescription>
              </div>
              <Button variant="outline" size="sm" onClick={downloadTemplate}>
                <Download className="h-4 w-4 mr-2" />Download Template
              </Button>
            </div>
          </CardHeader>
          <CardContent>
            <div
              className="border-2 border-dashed border-border rounded-xl p-12 flex flex-col items-center gap-4 cursor-pointer hover:border-primary/40 hover:bg-muted/20 transition-all"
              onDragOver={e => e.preventDefault()}
              onDrop={handleDrop}
              onClick={() => fileInputRef.current?.click()}
            >
              <FileSpreadsheet className="h-12 w-12 text-muted-foreground/50" />
              <div className="text-center">
                <p className="font-medium text-foreground">Drop your CSV here or click to browse</p>
                <p className="text-sm text-muted-foreground mt-1">Supports .csv files — up to 200 rows per import</p>
              </div>
              <Button variant="outline" type="button">
                <Upload className="h-4 w-4 mr-2" />Choose File
              </Button>
            </div>
            <input
              ref={fileInputRef}
              type="file"
              accept=".csv,text/csv"
              className="hidden"
              onChange={e => { const f = e.target.files?.[0]; if (f) handleFile(f); }}
            />
            {parseErrors.length > 0 && (
              <div className="mt-4 p-3 bg-destructive/10 border border-destructive/20 rounded-lg text-sm text-destructive">
                {parseErrors.map((e, i) => <p key={i}>{e}</p>)}
              </div>
            )}
          </CardContent>
        </Card>
      )}

      {/* Preview table */}
      {parsedRows.length > 0 && !isRunning && !done && (
        <Card className="shadow-sm">
          <CardHeader>
            <div className="flex items-center justify-between">
              <div>
                <CardTitle>Preview — {parsedRows.length} product{parsedRows.length !== 1 ? "s" : ""} from <span className="text-primary">{fileName}</span></CardTitle>
                <CardDescription>Review rows below then click Import to generate AI listings for all of them.</CardDescription>
              </div>
              <div className="flex gap-2">
                <Button variant="outline" onClick={() => { setParsedRows([]); setFileName(null); }}>
                  Change File
                </Button>
                <Button onClick={runImport} className="bg-accent hover:bg-accent/90 text-accent-foreground">
                  <Loader2 className="h-4 w-4 mr-2 hidden" />
                  Import &amp; Generate All
                </Button>
              </div>
            </div>
          </CardHeader>
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>#</TableHead>
                  <TableHead>Name</TableHead>
                  <TableHead>Brand</TableHead>
                  <TableHead>Category</TableHead>
                  <TableHead>Price</TableHead>
                  <TableHead>Condition</TableHead>
                  <TableHead>SKU</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {parsedRows.map((row, i) => (
                  <TableRow key={i}>
                    <TableCell className="text-muted-foreground text-sm">{i + 1}</TableCell>
                    <TableCell className="font-medium max-w-[200px] truncate">{row.name}</TableCell>
                    <TableCell className="text-muted-foreground">{row.brandName || "—"}</TableCell>
                    <TableCell className="text-muted-foreground">{row.category || "—"}</TableCell>
                    <TableCell className="text-muted-foreground">{row.price != null ? `$${row.price}` : "—"}</TableCell>
                    <TableCell><Badge variant="outline" className="capitalize">{row.condition}</Badge></TableCell>
                    <TableCell className="text-muted-foreground text-xs">{row.sku || "—"}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        </Card>
      )}

      {/* Progress */}
      {(isRunning || (done && results.length > 0)) && (
        <Card className="shadow-sm">
          <CardHeader>
            <div className="flex items-center justify-between">
              <CardTitle>
                {isRunning ? (
                  <span className="flex items-center gap-2"><Loader2 className="h-5 w-5 animate-spin" />Importing… {doneCount + errorCount} / {results.length}</span>
                ) : (
                  <span className="flex items-center gap-2"><CheckCircle2 className="h-5 w-5 text-green-500" />Import Complete</span>
                )}
              </CardTitle>
              {done && (
                <div className="flex gap-2 text-sm">
                  <span className="text-green-600 font-medium">{doneCount} succeeded</span>
                  {errorCount > 0 && <span className="text-destructive font-medium">{errorCount} failed</span>}
                </div>
              )}
            </div>
          </CardHeader>
          <CardContent className="space-y-4">
            <Progress value={progress} className="h-2" />
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>#</TableHead>
                    <TableHead>Product</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead>Action</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {results.map((r) => (
                    <TableRow key={r.index}>
                      <TableCell className="text-muted-foreground text-sm">{r.index + 1}</TableCell>
                      <TableCell className="font-medium max-w-[240px] truncate">{r.row.name}</TableCell>
                      <TableCell>
                        {statusBadge(r.status)}
                        {r.status === "error" && r.error && (
                          <p className="text-xs text-destructive mt-1">{r.error}</p>
                        )}
                      </TableCell>
                      <TableCell>
                        {r.status === "done" && r.productId && (
                          <Link href={`/products/${r.productId}`}>
                            <Button variant="outline" size="sm">View Listing</Button>
                          </Link>
                        )}
                        {r.status === "pending" && <span className="text-muted-foreground text-xs">Queued</span>}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
            {done && (
              <div className="flex gap-3 pt-2">
                <Link href="/products">
                  <Button>Go to Products</Button>
                </Link>
                <Button variant="outline" onClick={() => { setParsedRows([]); setResults([]); setFileName(null); setDone(false); }}>
                  Import More
                </Button>
              </div>
            )}
          </CardContent>
        </Card>
      )}
    </div>
  );
}
