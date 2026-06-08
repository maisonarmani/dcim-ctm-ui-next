import { Fragment, useCallback, useEffect, useMemo, useState } from "react";
import type { Rule } from "@/types";
import { useCustomTagRules } from "@/hooks/useCustomTagRules";
import { useDebounce } from "@/hooks/useDebounce";
import { format } from "date-fns";
import {
  ChevronDown,
  ChevronRight,
  ChevronUp,
  ChevronsUpDown,
  Download,
  Pencil,
  Search,
  Trash2,
  Tags,
  Upload,
  X,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { Input } from "@/components/ui/input";
import { RuleDetailRow } from "./RuleDetailRow";
import { ImportRulesDialog } from "./ImportRulesDialog";

interface RulesTableProps {
  onEditRule: (rule: Rule) => void;
  onDeleteSuccess: (message: string) => void;
  onDeleteError: (message: string) => void;
  onImportSuccess?: (message: string) => void;
  onImportError?: (message: string) => void;
  globalFilters?: {
    ibx?: string;
    region?: string;
    metro?: string;
    country?: string;
  };
  onRulesFetched?: (rules: Rule[]) => void;
}

type SortColumn = "customerName" | "uploadedOn" | "ibx";

const EMPTY_FILTERS: RulesTableProps["globalFilters"] = {};

export function RulesTable({
  onEditRule,
  onDeleteSuccess,
  onDeleteError,
  onImportSuccess,
  onImportError,
  globalFilters = EMPTY_FILTERS,
  onRulesFetched,
}: RulesTableProps) {
  const {
    rules,
    totalCount,
    isLoading,
    page,
    pageSize,
    sortBy,
    sortOrder,
    search,
    customerFilter,
    ibxFilter,
    fetchRules,
    setPage,
    setPageSize,
    setSort,
    setSearch,
    setCustomerFilter,
    setIbxFilter,
    removeRule,
  } = useCustomTagRules(globalFilters);

  const [assetSearchInput, setAssetSearchInput] = useState("");
  const [tagSearchInput, setTagSearchInput] = useState("");
  const debouncedAssetSearch = useDebounce(assetSearchInput, 300);
  const debouncedTagSearch = useDebounce(tagSearchInput, 300);
  const [expandedRows, setExpandedRows] = useState<Set<string>>(new Set());
  const [deleteTarget, setDeleteTarget] = useState<Rule | null>(null);
  const [selectedRows, setSelectedRows] = useState<Set<string>>(new Set());
  const [importDialogOpen, setImportDialogOpen] = useState(false);

  // Build unique customer list from fetched rules for the filter dropdown
  const customerNames = useMemo(() => {
    const names = new Set(rules.map((r) => r.customerName));
    return Array.from(names).sort();
  }, [rules]);

  // Build unique IBX list from fetched rules for the filter dropdown
  const ibxNames = useMemo(() => {
    const names = new Set(rules.map((r) => r.ibx));
    return Array.from(names).sort();
  }, [rules]);

  // When customer filter is active, search is client-side only (don't remove items from list).
  // When no customer filter, send the combined search to the server.
  const combinedSearch = debouncedAssetSearch || debouncedTagSearch
    ? [debouncedAssetSearch, debouncedTagSearch].filter(Boolean).join(" ")
    : "";

  useEffect(() => {
    setSearch(customerFilter ? "" : combinedSearch);
  }, [combinedSearch, customerFilter, setSearch]);

  // Auto-expand rows that match either search term
  useEffect(() => {
    const aq = debouncedAssetSearch.toLowerCase();
    const tq = debouncedTagSearch.toLowerCase();
    if (!aq && !tq) {
      setExpandedRows(new Set());
      return;
    }
    const matched = new Set(
      rules
        .filter(
          (r) =>
            (aq && r.assetIds.some((a) => a.toLowerCase().includes(aq))) ||
            (tq && r.tagIds.some((t) => t.toLowerCase().includes(tq)))
        )
        .map((r) => r.ruleId)
    );
    setExpandedRows(matched);
  }, [debouncedAssetSearch, debouncedTagSearch, rules]);

  // Fetch on mount and when pagination/sort/search/filter changes
  useEffect(() => {
    fetchRules(page, pageSize, sortBy, sortOrder);
  }, [fetchRules, page, pageSize, sortBy, sortOrder, search, customerFilter, ibxFilter]);

  // Notify parent when rules are fetched (for duplicate checking)
  useEffect(() => {
    onRulesFetched?.(rules);
  }, [rules, onRulesFetched]);

  // Sort handling
  const handleSort = useCallback(
    (column: SortColumn) => {
      if (sortBy === column) {
        setSort(column, sortOrder === "asc" ? "desc" : "asc");
      } else {
        setSort(column, "asc");
      }
    },
    [sortBy, sortOrder, setSort]
  );

  const getSortIcon = (column: SortColumn) => {
    if (sortBy !== column) return <ChevronsUpDown className="h-4 w-4" />;
    return sortOrder === "asc" ? (
      <ChevronUp className="h-4 w-4" />
    ) : (
      <ChevronDown className="h-4 w-4" />
    );
  };

  // Expand/collapse
  const toggleExpand = useCallback((ruleId: string) => {
    setExpandedRows((prev) => {
      const next = new Set(prev);
      if (next.has(ruleId)) {
        next.delete(ruleId);
      } else {
        next.add(ruleId);
      }
      return next;
    });
  }, []);

  // Delete
  const handleDelete = async () => {
    if (!deleteTarget) return;
    try {
      await removeRule(deleteTarget.ruleId);
      onDeleteSuccess("Rule deleted successfully");
    } catch {
      onDeleteError("Failed to delete rule");
    } finally {
      setDeleteTarget(null);
    }
  };

  // Pagination
  const totalPages = Math.ceil(totalCount / pageSize);

  // Truncate ID lists for display
  const formatIds = (ids: string[], max = 3) =>
    ids.length > max
      ? `${ids.slice(0, max).join(", ")}… (+${ids.length - max})`
      : ids.join(", ");

  // Count matches per column
  const assetMatchCount = useMemo(() => {
    if (!debouncedAssetSearch) return 0;
    const q = debouncedAssetSearch.toLowerCase();
    let count = 0;
    for (const rule of rules) {
      count += rule.assetIds.filter((a) => a.toLowerCase().includes(q)).length;
    }
    return count;
  }, [debouncedAssetSearch, rules]);

  const tagMatchCount = useMemo(() => {
    if (!debouncedTagSearch) return 0;
    const q = debouncedTagSearch.toLowerCase();
    let count = 0;
    for (const rule of rules) {
      count += rule.tagIds.filter((t) => t.toLowerCase().includes(q)).length;
    }
    return count;
  }, [debouncedTagSearch, rules]);

  // --- Row selection ---
  const isAllSelected =
    rules.length > 0 && rules.every((r) => selectedRows.has(r.ruleId));
  const isSomeSelected =
    rules.some((r) => selectedRows.has(r.ruleId)) && !isAllSelected;

  const toggleSelectAll = useCallback(() => {
    setSelectedRows((prev) => {
      if (isAllSelected) {
        // Deselect all on current page
        const next = new Set(prev);
        for (const r of rules) next.delete(r.ruleId);
        return next;
      }
      // Select all on current page
      const next = new Set(prev);
      for (const r of rules) next.add(r.ruleId);
      return next;
    });
  }, [rules, isAllSelected]);

  const toggleSelectRow = useCallback((ruleId: string) => {
    setSelectedRows((prev) => {
      const next = new Set(prev);
      if (next.has(ruleId)) {
        next.delete(ruleId);
      } else {
        next.add(ruleId);
      }
      return next;
    });
  }, []);

  const selectedRules = useMemo(
    () => rules.filter((r) => selectedRows.has(r.ruleId)),
    [rules, selectedRows]
  );

  // --- Excel export ---
  const handleExport = useCallback(async () => {
    const XLSX = await import("xlsx");
    const data = (selectedRules.length > 0 ? selectedRules : rules).map(
      (r) => ({
        "Rule ID": r.ruleId,
        Customer: r.customerName,
        "Customer ID": r.ucmId,
        IBX: r.ibx,
        "Asset IDs": r.assetIds.join(", "),
        "Tag IDs": r.tagIds.join(", "),
        "Uploaded On": r.uploadedOn
          ? format(new Date(r.uploadedOn), "yyyy-MM-dd HH:mm:ss")
          : "",
      })
    );
    const ws = XLSX.utils.json_to_sheet(data);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, "Rules");
    XLSX.writeFile(
      wb,
      `custom-tag-rules-${format(new Date(), "yyyy-MM-dd")}.xlsx`
    );
  }, [selectedRules, rules]);

  return (
    <div className="space-y-4">
      {/* Selection toolbar */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2 text-sm text-muted-foreground">
          {selectedRows.size > 0 && (
            <span>{selectedRows.size} selected</span>
          )}
        </div>
        <div className="flex items-center gap-2">
          <Tooltip>
            <TooltipTrigger asChild>
              <Button
                variant="outline"
                size="sm"
                onClick={() => setImportDialogOpen(true)}
              >
                <Upload className="mr-2 h-4 w-4" />
                Import
              </Button>
            </TooltipTrigger>
            <TooltipContent>Import rules from Excel (.xlsx)</TooltipContent>
          </Tooltip>
          <Tooltip>
            <TooltipTrigger asChild>
              <Button variant="outline" size="sm" onClick={handleExport}>
                <Download className="mr-2 h-4 w-4" />
                {selectedRows.size > 0
                  ? `Export ${selectedRows.size}`
                  : "Export All"}
              </Button>
            </TooltipTrigger>
            <TooltipContent>
              {selectedRows.size > 0
                ? `Export ${selectedRows.size} selected rule${selectedRows.size > 1 ? "s" : ""} to Excel`
                : "Export all rules on this page to Excel"}
            </TooltipContent>
          </Tooltip>
        </div>
      </div>

      <div className="rounded-md border">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead className="w-[40px]">
                <Checkbox
                  checked={isAllSelected ? true : isSomeSelected ? "indeterminate" : false}
                  onCheckedChange={toggleSelectAll}
                  aria-label="Select all"
                />
              </TableHead>
              <TableHead className="w-[40px]" />
              <TableHead>
                <Button
                  variant="ghost"
                  size="sm"
                  className="-ml-3 h-8"
                  onClick={() => handleSort("customerName")}
                >
                  Customer
                  {getSortIcon("customerName")}
                </Button>
              </TableHead>
              <TableHead>
                <Button
                  variant="ghost"
                  size="sm"
                  className="-ml-3 h-8"
                  onClick={() => handleSort("ibx")}
                >
                  IBX
                  {getSortIcon("ibx")}
                </Button>
              </TableHead>
              <TableHead className="min-w-[160px]">Assets</TableHead>
              <TableHead className="min-w-[160px]">Tags</TableHead>
              <TableHead>
                <Button
                  variant="ghost"
                  size="sm"
                  className="-ml-3 h-8"
                  onClick={() => handleSort("uploadedOn")}
                >
                  Uploaded
                  {getSortIcon("uploadedOn")}
                </Button>
              </TableHead>
              <TableHead className="w-[100px] text-right">Actions</TableHead>
            </TableRow>
            {/* Inline column filters */}
            <TableRow className="bg-muted/30 hover:bg-muted/30">
              <TableHead />
              <TableHead />
              <TableHead>
                <Select
                  value={customerFilter || "__all__"}
                  onValueChange={(v) => setCustomerFilter(v === "__all__" ? "" : v)}
                >
                  <SelectTrigger className="h-8 text-xs">
                    <SelectValue placeholder="All" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="__all__">All</SelectItem>
                    {customerNames.map((name) => (
                      <SelectItem key={name} value={name}>
                        {name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </TableHead>
              <TableHead>
                <Select
                  value={ibxFilter || "__all__"}
                  onValueChange={(v) => setIbxFilter(v === "__all__" ? "" : v)}
                >
                  <SelectTrigger className="h-8 text-xs">
                    <SelectValue placeholder="All" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="__all__">All</SelectItem>
                    {ibxNames.map((name) => (
                      <SelectItem key={name} value={name}>
                        {name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </TableHead>
              <TableHead>
                <div className="relative">
                  <Search className="absolute left-2 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground" />
                  <Input
                    placeholder="Search assets…"
                    value={assetSearchInput}
                    onChange={(e) => setAssetSearchInput(e.target.value)}
                    className="h-8 pl-7 pr-7 text-xs"
                  />
                  {assetSearchInput && (
                    <button
                      type="button"
                      onClick={() => setAssetSearchInput("")}
                      className="absolute right-2 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                    >
                      <X className="h-3.5 w-3.5" />
                    </button>
                  )}
                  {debouncedAssetSearch && assetMatchCount > 0 && (
                    <span className="absolute right-8 top-1/2 -translate-y-1/2 rounded-full bg-primary px-1.5 py-0.5 text-[10px] font-semibold text-primary-foreground">
                      {assetMatchCount}
                    </span>
                  )}
                </div>
              </TableHead>
              <TableHead>
                <div className="relative">
                  <Search className="absolute left-2 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground" />
                  <Input
                    placeholder="Search tags…"
                    value={tagSearchInput}
                    onChange={(e) => setTagSearchInput(e.target.value)}
                    className="h-8 pl-7 pr-7 text-xs"
                  />
                  {tagSearchInput && (
                    <button
                      type="button"
                      onClick={() => setTagSearchInput("")}
                      className="absolute right-2 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                    >
                      <X className="h-3.5 w-3.5" />
                    </button>
                  )}
                  {debouncedTagSearch && tagMatchCount > 0 && (
                    <span className="absolute right-8 top-1/2 -translate-y-1/2 rounded-full bg-primary px-1.5 py-0.5 text-[10px] font-semibold text-primary-foreground">
                      {tagMatchCount}
                    </span>
                  )}
                </div>
              </TableHead>
              <TableHead />
              <TableHead />
            </TableRow>
          </TableHeader>
          <TableBody>
            {isLoading ? (
              Array.from({ length: 5 }).map((_, i) => (
                <TableRow key={i}>
                  <TableCell>
                    <Skeleton className="h-4 w-4" />
                  </TableCell>
                  <TableCell>
                    <Skeleton className="h-4 w-4" />
                  </TableCell>
                  <TableCell>
                    <Skeleton className="h-4 w-full" />
                  </TableCell>
                  <TableCell>
                    <Skeleton className="h-4 w-full" />
                  </TableCell>
                  <TableCell>
                    <Skeleton className="h-4 w-24" />
                  </TableCell>
                  <TableCell>
                    <Skeleton className="h-4 w-32" />
                  </TableCell>
                  <TableCell>
                    <Skeleton className="h-4 w-16" />
                  </TableCell>
                  <TableCell>
                    <Skeleton className="h-4 w-16" />
                  </TableCell>
                </TableRow>
              ))
            ) : rules.length === 0 ? (
              <TableRow>
                <TableCell colSpan={8} className="h-48">
                  <div className="flex flex-col items-center justify-center text-muted-foreground">
                    {combinedSearch ? (
                      <>
                        <Search className="h-12 w-12 mb-4 opacity-30" />
                        <p className="text-lg font-medium">No results found</p>
                        <p className="text-sm">
                          Try a different search term.
                        </p>
                      </>
                    ) : (
                      <>
                        <Tags className="h-12 w-12 mb-4 opacity-30" />
                        <p className="text-lg font-medium">No custom tag rules yet</p>
                        <p className="text-sm">
                          Create one to get started.
                        </p>
                      </>
                    )}
                  </div>
                </TableCell>
              </TableRow>
            ) : (
              rules.map((rule) => (
                <Fragment key={rule.ruleId}>
                  <TableRow className="group">
                    <TableCell>
                      <Checkbox
                        checked={selectedRows.has(rule.ruleId)}
                        onCheckedChange={() => toggleSelectRow(rule.ruleId)}
                        aria-label={`Select rule ${rule.ruleId}`}
                      />
                    </TableCell>
                    <TableCell>
                      <Button
                        variant="ghost"
                        size="icon"
                        className="h-6 w-6"
                        onClick={() => toggleExpand(rule.ruleId)}
                        aria-label={
                          expandedRows.has(rule.ruleId) ? "Collapse" : "Expand"
                        }
                      >
                        {expandedRows.has(rule.ruleId) ? (
                          <ChevronDown className="h-4 w-4" />
                        ) : (
                          <ChevronRight className="h-4 w-4" />
                        )}
                      </Button>
                    </TableCell>
                    <TableCell>{rule.customerName}</TableCell>
                    <TableCell>{rule.ibx}</TableCell>
                    <TableCell className="font-mono text-xs">
                      {formatIds(rule.assetIds)}
                    </TableCell>
                    <TableCell className="font-mono text-xs">
                      {formatIds(rule.tagIds)}
                    </TableCell>
                    <TableCell>
                      {rule.uploadedOn
                        ? format(new Date(rule.uploadedOn), "MMM d, yyyy h:mm a")
                        : "—"}
                    </TableCell>
                    <TableCell className="text-right">
                      <div className="flex items-center justify-end gap-1">
                        <Tooltip>
                          <TooltipTrigger asChild>
                            <Button
                              variant="ghost"
                              size="icon"
                              className="h-8 w-8"
                              onClick={() => onEditRule(rule)}
                            >
                              <Pencil className="h-4 w-4" />
                              <span className="sr-only">Edit rule</span>
                            </Button>
                          </TooltipTrigger>
                          <TooltipContent>Edit</TooltipContent>
                        </Tooltip>
                        <Tooltip>
                          <TooltipTrigger asChild>
                            <Button
                              variant="ghost"
                              size="icon"
                              className="h-8 w-8 text-destructive hover:text-destructive"
                              onClick={() => setDeleteTarget(rule)}
                            >
                              <Trash2 className="h-4 w-4" />
                              <span className="sr-only">Delete rule</span>
                            </Button>
                          </TooltipTrigger>
                          <TooltipContent>Delete</TooltipContent>
                        </Tooltip>
                      </div>
                    </TableCell>
                  </TableRow>
                  {expandedRows.has(rule.ruleId) && (
                    <TableRow key={`${rule.ruleId}-detail`}>
                      <TableCell colSpan={8} className="p-0">
                        <RuleDetailRow ruleId={rule.ruleId} assetSearch={debouncedAssetSearch} tagSearch={debouncedTagSearch} />
                      </TableCell>
                    </TableRow>
                  )}
                </Fragment>
              ))
            )}
          </TableBody>
        </Table>
      </div>

      {/* Pagination */}
      {totalCount > 0 && (
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2 text-sm text-muted-foreground">
            <span>Rows per page</span>
            <Select
              value={String(pageSize)}
              onValueChange={(v) => setPageSize(Number(v))}
            >
              <SelectTrigger className="h-8 w-[70px]">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {[10, 25, 50, 100].map((size) => (
                  <SelectItem key={size} value={String(size)}>
                    {size}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <span>
              {page * pageSize + 1}–{Math.min((page + 1) * pageSize, totalCount)} of{" "}
              {totalCount}
            </span>
          </div>
          <div className="flex gap-1">
            <Button
              variant="outline"
              size="sm"
              onClick={() => setPage(page - 1)}
              disabled={page === 0}
            >
              Previous
            </Button>
            <Button
              variant="outline"
              size="sm"
              onClick={() => setPage(page + 1)}
              disabled={page >= totalPages - 1}
            >
              Next
            </Button>
          </div>
        </div>
      )}

      {/* Delete confirmation */}
      <AlertDialog
        open={deleteTarget !== null}
        onOpenChange={(open) => {
          if (!open) setDeleteTarget(null);
        }}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete Rule</AlertDialogTitle>
            <AlertDialogDescription>
              The customer will no longer see tagpoint data for the selected
              assets and tags. This action cannot be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={handleDelete}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
            >
              Delete
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* Import dialog */}
      <ImportRulesDialog
        open={importDialogOpen}
        onOpenChange={(open) => {
          setImportDialogOpen(open);
          if (!open) {
            // Refresh table after dialog closes
            fetchRules(page, pageSize, sortBy, sortOrder);
          }
        }}
        onSuccess={(msg) => onImportSuccess?.(msg)}
        onError={(msg) => onImportError?.(msg)}
      />
    </div>
  );
}
