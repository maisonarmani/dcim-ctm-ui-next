import { useCallback, useRef, useState } from "react";
import * as api from "@/lib/api";
import {
  AlertCircle,
  CheckCircle2,
  Download,
  FileSpreadsheet,
  Upload,
  X,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Spinner } from "@/components/ui/skeleton";

// ---- Types ----

interface ImportRulesDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSuccess: (message: string) => void;
  onError: (message: string) => void;
}

interface ParsedRow {
  row: number;
  ibx: string;
  customerName: string;
  ucmId: string;
  assetIds: string[];
  tagIds: string[];
  errors: string[];
}

type ImportStep = "upload" | "preview" | "importing" | "done";

const REQUIRED_COLUMNS = [
  "IBX",
  "Customer",
  "Customer ID",
  "Asset IDs",
  "Tag IDs",
] as const;

// ---- Template download ----

async function downloadTemplate() {
  const XLSX = await import("xlsx");
  const templateData = [
    {
      IBX: "DC1",
      Customer: "Acme Corporation",
      "Customer ID": "UCM-1001",
      "Asset IDs": "AST-1001, AST-1002",
      "Tag IDs": "TAG-001, TAG-002, TAG-003",
    },
    {
      IBX: "DC2",
      Customer: "Wayne Enterprises",
      "Customer ID": "UCM-2001",
      "Asset IDs": "AST-2001",
      "Tag IDs": "TAG-004",
    },
  ];
  const ws = XLSX.utils.json_to_sheet(templateData);

  // Set column widths
  ws["!cols"] = [
    { wch: 8 },  // IBX
    { wch: 25 }, // Customer
    { wch: 15 }, // Customer ID
    { wch: 30 }, // Asset IDs
    { wch: 30 }, // Tag IDs
  ];

  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, "Rules");
  XLSX.writeFile(wb, "custom-tag-rules-template.xlsx");
}

// ---- Validation ----

function validateRow(
  raw: Record<string, string>,
  index: number
): ParsedRow {
  const errors: string[] = [];

  const ibx = raw["IBX"]?.trim() ?? "";
  const customerName = raw["Customer"]?.trim() ?? "";
  const ucmId = raw["Customer ID"]?.trim() ?? "";
  const assetIdsRaw = raw["Asset IDs"]?.trim() ?? "";
  const tagIdsRaw = raw["Tag IDs"]?.trim() ?? "";

  if (!ibx) errors.push("IBX is required");
  if (!customerName) errors.push("Customer is required");
  if (!ucmId) errors.push("Customer ID is required");

  const assetIds = assetIdsRaw
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean);
  const tagIds = tagIdsRaw
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean);

  if (assetIds.length === 0) errors.push("At least one Asset ID is required");
  if (tagIds.length === 0) errors.push("At least one Tag ID is required");

  return {
    row: index + 2, // 1-indexed, row 1 is header
    ibx,
    customerName,
    ucmId,
    assetIds,
    tagIds,
    errors,
  };
}

// ---- Component ----

export function ImportRulesDialog({
  open,
  onOpenChange,
  onSuccess,
  onError,
}: ImportRulesDialogProps) {
  const [step, setStep] = useState<ImportStep>("upload");
  const [parsedRows, setParsedRows] = useState<ParsedRow[]>([]);
  const [fileName, setFileName] = useState("");
  const [importProgress, setImportProgress] = useState({ done: 0, total: 0 });
  const [importResult, setImportResult] = useState({
    created: 0,
    failed: 0,
    errors: [] as string[],
  });
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [isDragging, setIsDragging] = useState(false);

  const validRows = parsedRows.filter((r) => r.errors.length === 0);
  const invalidRows = parsedRows.filter((r) => r.errors.length > 0);

  // Reset state when dialog closes
  const handleOpenChange = useCallback(
    (nextOpen: boolean) => {
      if (!nextOpen) {
        setStep("upload");
        setParsedRows([]);
        setFileName("");
        setImportProgress({ done: 0, total: 0 });
        setImportResult({ created: 0, failed: 0, errors: [] });
        if (fileInputRef.current) fileInputRef.current.value = "";
      }
      onOpenChange(nextOpen);
    },
    [onOpenChange]
  );

  // Parse Excel file
  const parseFile = useCallback(async (file: File) => {
    const XLSX = await import("xlsx");
    const buf = await file.arrayBuffer();
    const wb = XLSX.read(buf, { type: "array" });
    const ws = wb.Sheets[wb.SheetNames[0]];
    const rows = XLSX.utils.sheet_to_json<Record<string, string>>(ws);

    if (rows.length === 0) {
      throw new Error("The file contains no data rows.");
    }

    // Check for required columns
    const headers = Object.keys(rows[0]);
    const missing = REQUIRED_COLUMNS.filter(
      (col) => !headers.includes(col)
    );
    if (missing.length > 0) {
      throw new Error(
        `Missing required columns: ${missing.join(", ")}. Download the template for the correct format.`
      );
    }

    return rows.map((row, i) => validateRow(row, i));
  }, []);

  // Handle file selection
  const handleFileSelect = useCallback(
    async (file: File) => {
      setFileName(file.name);
      try {
        const parsed = await parseFile(file);
        setParsedRows(parsed);
        setStep("preview");
      } catch (err) {
        onError(
          err instanceof Error
            ? err.message
            : "Failed to read the file."
        );
      }
    },
    [parseFile, onError]
  );

  const handleFileInputChange = useCallback(
    (e: React.ChangeEvent<HTMLInputElement>) => {
      const file = e.target.files?.[0];
      if (file) handleFileSelect(file);
    },
    [handleFileSelect]
  );

  // Drag-and-drop
  const handleDrop = useCallback(
    (e: React.DragEvent) => {
      e.preventDefault();
      setIsDragging(false);
      const file = e.dataTransfer.files[0];
      if (
        file &&
        (file.name.endsWith(".xlsx") || file.name.endsWith(".xls"))
      ) {
        handleFileSelect(file);
      } else {
        onError("Please upload an Excel file (.xlsx or .xls)");
      }
    },
    [handleFileSelect, onError]
  );

  const handleDragOver = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(true);
  }, []);

  const handleDragLeave = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
  }, []);

  // Import valid rows
  const handleConfirmImport = useCallback(async () => {
    setStep("importing");
    setImportProgress({ done: 0, total: validRows.length });

    let created = 0;
    let failed = 0;
    const errors: string[] = [];

    for (const row of validRows) {
      try {
        const resp = await api.saveRule({
          ibx: row.ibx,
          ucmId: row.ucmId,
          customerName: row.customerName,
          assetIds: row.assetIds,
          tagIds: row.tagIds,
        });
        if (resp.status === "error") {
          failed++;
          errors.push(`Row ${row.row}: ${resp.message ?? "Server error"}`);
        } else {
          created++;
        }
      } catch (err) {
        failed++;
        errors.push(
          `Row ${row.row}: ${err instanceof Error ? err.message : "Unknown error"}`
        );
      }
      setImportProgress((p) => ({ ...p, done: p.done + 1 }));
    }

    setImportResult({ created, failed, errors });
    setStep("done");

    if (created > 0) {
      onSuccess(
        `Imported ${created} rule${created !== 1 ? "s" : ""} successfully${
          failed > 0 ? ` (${failed} failed)` : ""
        }`
      );
    }
    if (created === 0 && failed > 0) {
      onError(`Import failed. ${errors[0]}`);
    }
  }, [validRows, onSuccess, onError]);

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent className="max-w-3xl max-h-[85vh] flex flex-col">
        <DialogHeader>
          <DialogTitle>
            {step === "upload" && "Import Rules from Excel"}
            {step === "preview" && "Review Import"}
            {step === "importing" && "Importing…"}
            {step === "done" && "Import Complete"}
          </DialogTitle>
          <DialogDescription>
            {step === "upload" &&
              "Upload an Excel file to bulk-create rules. Download the template first to ensure the correct format."}
            {step === "preview" &&
              `${parsedRows.length} row${parsedRows.length !== 1 ? "s" : ""} found in ${fileName}. Review below before importing.`}
            {step === "importing" &&
              `Processing ${importProgress.done} of ${importProgress.total}…`}
            {step === "done" &&
              `${importResult.created} created, ${importResult.failed} failed.`}
          </DialogDescription>
        </DialogHeader>

        {/* Step 1: Upload */}
        {step === "upload" && (
          <div className="space-y-4 py-4">
            {/* Template download */}
            <div className="flex items-center gap-3 rounded-lg border border-dashed p-4">
              <FileSpreadsheet className="h-8 w-8 text-green-600 shrink-0" />
              <div className="flex-1">
                <p className="text-sm font-medium">
                  Download Template
                </p>
                <p className="text-xs text-muted-foreground">
                  Use this template to ensure the correct column format.
                  Required columns: IBX, Customer, Customer ID, Asset IDs, Tag IDs.
                </p>
              </div>
              <Button variant="outline" size="sm" onClick={downloadTemplate}>
                <Download className="mr-2 h-4 w-4" />
                Template
              </Button>
            </div>

            {/* Drop zone */}
            <div
              onDrop={handleDrop}
              onDragOver={handleDragOver}
              onDragLeave={handleDragLeave}
              className={`flex flex-col items-center justify-center gap-3 rounded-lg border-2 border-dashed p-8 transition-colors ${
                isDragging
                  ? "border-primary bg-primary/5"
                  : "border-muted-foreground/25 hover:border-muted-foreground/50"
              }`}
            >
              <Upload className="h-10 w-10 text-muted-foreground/50" />
              <div className="text-center">
                <p className="text-sm font-medium">
                  Drag & drop your Excel file here
                </p>
                <p className="text-xs text-muted-foreground mt-1">
                  or click to browse (.xlsx, .xls)
                </p>
              </div>
              <input
                ref={fileInputRef}
                type="file"
                accept=".xlsx,.xls"
                className="hidden"
                onChange={handleFileInputChange}
              />
              <Button
                variant="secondary"
                size="sm"
                onClick={() => fileInputRef.current?.click()}
              >
                Browse Files
              </Button>
            </div>
          </div>
        )}

        {/* Step 2: Preview */}
        {step === "preview" && (
          <div className="flex-1 min-h-0 flex flex-col gap-3 py-2">
            {/* Summary badges */}
            <div className="flex items-center gap-3">
              <Badge variant="default" className="gap-1">
                <CheckCircle2 className="h-3 w-3" />
                {validRows.length} valid
              </Badge>
              {invalidRows.length > 0 && (
                <Badge variant="destructive" className="gap-1">
                  <AlertCircle className="h-3 w-3" />
                  {invalidRows.length} invalid
                </Badge>
              )}
              <span className="text-xs text-muted-foreground ml-auto">
                Only valid rows will be imported
              </span>
            </div>

            {/* Preview table */}
            <div className="flex-1 overflow-auto rounded-md border min-h-0 max-h-[45vh]">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead className="w-[50px]">Row</TableHead>
                    <TableHead className="w-[60px]">Status</TableHead>
                    <TableHead>IBX</TableHead>
                    <TableHead>Customer</TableHead>
                    <TableHead>Customer ID</TableHead>
                    <TableHead>Asset IDs</TableHead>
                    <TableHead>Tag IDs</TableHead>
                    <TableHead>Errors</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {parsedRows.map((pr) => (
                    <TableRow
                      key={pr.row}
                      className={
                        pr.errors.length > 0 ? "bg-destructive/5" : ""
                      }
                    >
                      <TableCell className="font-mono text-xs">
                        {pr.row}
                      </TableCell>
                      <TableCell>
                        {pr.errors.length === 0 ? (
                          <CheckCircle2 className="h-4 w-4 text-green-600" />
                        ) : (
                          <AlertCircle className="h-4 w-4 text-destructive" />
                        )}
                      </TableCell>
                      <TableCell className="text-xs">{pr.ibx || "—"}</TableCell>
                      <TableCell className="text-xs">
                        {pr.customerName || "—"}
                      </TableCell>
                      <TableCell className="text-xs font-mono">
                        {pr.ucmId || "—"}
                      </TableCell>
                      <TableCell className="text-xs font-mono max-w-[150px] truncate">
                        {pr.assetIds.length > 0
                          ? pr.assetIds.join(", ")
                          : "—"}
                      </TableCell>
                      <TableCell className="text-xs font-mono max-w-[150px] truncate">
                        {pr.tagIds.length > 0 ? pr.tagIds.join(", ") : "—"}
                      </TableCell>
                      <TableCell className="text-xs text-destructive max-w-[200px]">
                        {pr.errors.join("; ")}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          </div>
        )}

        {/* Step 3: Importing progress */}
        {step === "importing" && (
          <div className="flex flex-col items-center justify-center gap-4 py-12">
            <Spinner className="h-8 w-8" />
            <div className="text-center">
              <p className="text-sm font-medium">
                Importing rules…
              </p>
              <p className="text-xs text-muted-foreground mt-1">
                {importProgress.done} of {importProgress.total} processed
              </p>
            </div>
            {/* Progress bar */}
            <div className="w-full max-w-xs h-2 rounded-full bg-muted overflow-hidden">
              <div
                className="h-full bg-primary transition-all duration-300"
                style={{
                  width: `${
                    importProgress.total > 0
                      ? (importProgress.done / importProgress.total) * 100
                      : 0
                  }%`,
                }}
              />
            </div>
          </div>
        )}

        {/* Step 4: Done */}
        {step === "done" && (
          <div className="space-y-4 py-4">
            <div className="flex items-center gap-3 rounded-lg border p-4">
              {importResult.created > 0 ? (
                <CheckCircle2 className="h-8 w-8 text-green-600 shrink-0" />
              ) : (
                <AlertCircle className="h-8 w-8 text-destructive shrink-0" />
              )}
              <div>
                <p className="text-sm font-medium">
                  {importResult.created > 0
                    ? `${importResult.created} rule${importResult.created !== 1 ? "s" : ""} imported`
                    : "No rules were imported"}
                </p>
                {importResult.failed > 0 && (
                  <p className="text-xs text-destructive mt-0.5">
                    {importResult.failed} failed
                  </p>
                )}
              </div>
            </div>

            {importResult.errors.length > 0 && (
              <div className="rounded-md border border-destructive/30 bg-destructive/5 p-3">
                <p className="text-xs font-medium text-destructive mb-1">
                  Errors:
                </p>
                <ul className="list-disc pl-4 space-y-0.5">
                  {importResult.errors.slice(0, 10).map((err, i) => (
                    <li key={i} className="text-xs text-destructive">
                      {err}
                    </li>
                  ))}
                  {importResult.errors.length > 10 && (
                    <li className="text-xs text-muted-foreground">
                      … and {importResult.errors.length - 10} more
                    </li>
                  )}
                </ul>
              </div>
            )}
          </div>
        )}

        <DialogFooter>
          {step === "upload" && (
            <Button variant="outline" onClick={() => handleOpenChange(false)}>
              Cancel
            </Button>
          )}

          {step === "preview" && (
            <>
              <Button
                variant="outline"
                onClick={() => {
                  setStep("upload");
                  setParsedRows([]);
                  setFileName("");
                  if (fileInputRef.current) fileInputRef.current.value = "";
                }}
              >
                <X className="mr-2 h-4 w-4" />
                Choose Different File
              </Button>
              <Button
                onClick={handleConfirmImport}
                disabled={validRows.length === 0}
              >
                <Upload className="mr-2 h-4 w-4" />
                Import {validRows.length} Rule{validRows.length !== 1 ? "s" : ""}
              </Button>
            </>
          )}

          {step === "importing" && (
            <Button variant="outline" disabled>
              Importing…
            </Button>
          )}

          {step === "done" && (
            <Button onClick={() => handleOpenChange(false)}>
              Close
            </Button>
          )}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
