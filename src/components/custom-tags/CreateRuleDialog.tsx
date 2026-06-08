import { useCallback, useEffect, useMemo, useState } from "react";
import type { Customer, IBX, Rule, RuleFormData } from "@/types";
import { useIbxData } from "@/hooks/useIbxData";
import * as api from "@/lib/api";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { IbxSelect } from "./IbxSelect";
import { TypeAheadCombobox } from "./TypeAheadCombobox";
import { MultiSelectCombobox } from "./MultiSelectCombobox";
import { Spinner } from "@/components/ui/skeleton";

interface CreateRuleDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  ibxList: IBX[];
  ibxListLoading: boolean;
  existingRules: Rule[];
  editingRule: Rule | null;
  onSuccess: (message: string) => void;
  onError: (message: string, details?: string[]) => void;
}

export function CreateRuleDialog({
  open,
  onOpenChange,
  ibxList,
  ibxListLoading,
  existingRules,
  editingRule,
  onSuccess,
  onError,
}: CreateRuleDialogProps) {
  const isUpdateMode = editingRule !== null;

  // Form state
  const [ibx, setIbx] = useState<string | null>(null);
  const [ucmId, setUcmId] = useState<string | null>(null);
  const [customerName, setCustomerName] = useState<string | null>(null);
  const [assetIds, setAssetIds] = useState<string[]>([]);
  const [tagIds, setTagIds] = useState<string[]>([]);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [tagsLoaded, setTagsLoaded] = useState(false);

  // All customers (independent of IBX)
  const [allCustomers, setAllCustomers] = useState<Customer[]>([]);
  const [isLoadingAllCustomers, setIsLoadingAllCustomers] = useState(false);

  // IBX-dependent data (assets, tags)
  const {
    assets,
    tags,
    isLoadingAssets,
    isLoadingTags,
    fetchTags,
    clearTags,
  } = useIbxData(ibx);

  // Fetch all customers when dialog opens
  useEffect(() => {
    if (!open) return;
    let cancelled = false;
    setIsLoadingAllCustomers(true);
    api.fetchAllCustomers()
      .then((custs) => {
        if (!cancelled) setAllCustomers(custs);
      })
      .catch(() => {})
      .finally(() => {
        if (!cancelled) setIsLoadingAllCustomers(false);
      });
    return () => { cancelled = true; };
  }, [open]);

  // Reset form when dialog opens
  useEffect(() => {
    if (open) {
      if (editingRule) {
        setUcmId(editingRule.ucmId);
        setCustomerName(editingRule.customerName);
        setIbx(editingRule.ibx);
        setAssetIds([...editingRule.assetIds]);
        setTagIds([...editingRule.tagIds]);
      } else {
        setUcmId(null);
        setCustomerName(null);
        setIbx(null);
        setAssetIds([]);
        setTagIds([]);
      }
      setErrors({});
      setTagsLoaded(false);
    }
  }, [open, editingRule]);

  // Customer selection
  const handleCustomerSelect = useCallback(
    (id: string) => {
      setUcmId(id);
      const cust = allCustomers.find((c) => c.id === id);
      setCustomerName(cust?.name ?? null);
      // Clear downstream: IBX, assets, tags
      setIbx(null);
      setAssetIds([]);
      setTagIds([]);
      clearTags();
      setTagsLoaded(false);
      setErrors((e) => {
        const next = { ...e };
        delete next.customer;
        return next;
      });
    },
    [allCustomers, clearTags]
  );

  // IBX change → clear assets & tags
  const handleIbxChange = useCallback(
    (value: string) => {
      setIbx(value);
      setAssetIds([]);
      setTagIds([]);
      clearTags();
      setTagsLoaded(false);
      setErrors((e) => {
        const next = { ...e };
        delete next.ibx;
        return next;
      });
    },
    [clearTags]
  );

  // Asset selection → update list, clear tags cache
  const handleAssetSelectionChange = useCallback(
    (ids: string[]) => {
      setAssetIds(ids);
      clearTags();
      setTagsLoaded(false);
      setErrors((e) => {
        const next = { ...e };
        delete next.assets;
        return next;
      });
    },
    [clearTags]
  );

  // In edit mode, eagerly load tags once assets are set
  useEffect(() => {
    if (open && editingRule && !tagsLoaded && assetIds.length > 0) {
      fetchTags(assetIds);
      setTagsLoaded(true);
    }
  }, [open, editingRule, tagsLoaded, assetIds, fetchTags]);

  // Tag field: lazy-load tags when user focuses / opens
  const handleTagFieldFocus = useCallback(() => {
    if (!tagsLoaded && assetIds.length > 0) {
      fetchTags(assetIds);
      setTagsLoaded(true);
    }
  }, [tagsLoaded, assetIds, fetchTags]);

  // Tag selection → update list
  const handleTagSelectionChange = useCallback(
    (ids: string[]) => {
      setTagIds(ids);
      setErrors((e) => {
        const next = { ...e };
        delete next.tags;
        return next;
      });
    },
    []
  );

  // Duplicate detection
  const isDuplicate = useMemo(() => {
    if (!ibx || !ucmId || assetIds.length === 0 || tagIds.length === 0) return false;
    return existingRules.some(
      (rule) =>
        rule.ibx === ibx &&
        rule.ucmId === ucmId &&
        JSON.stringify([...rule.assetIds].sort()) === JSON.stringify([...assetIds].sort()) &&
        JSON.stringify([...rule.tagIds].sort()) === JSON.stringify([...tagIds].sort())
    );
  }, [ibx, ucmId, assetIds, tagIds, existingRules]);

  // Validation
  const validate = (): boolean => {
    const newErrors: Record<string, string> = {};
    if (!ibx) newErrors.ibx = "IBX is required";
    if (!ucmId) newErrors.customer = "Customer is required";
    if (assetIds.length === 0) newErrors.assets = "At least one asset is required";
    if (tagIds.length === 0) newErrors.tags = "At least one tag is required";
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  // Submit
  const handleSubmit = async () => {
    if (!validate()) return;
    if (isDuplicate) {
      onError("This rule already exists. Please modify the selections.");
      return;
    }

    setIsSubmitting(true);
    const payload: RuleFormData = {
      ibx: ibx!,
      ucmId: ucmId!,
      customerName: customerName!,
      assetIds,
      tagIds,
    };

    try {
      const response = isUpdateMode
        ? await api.updateRule(editingRule!.ruleId, payload)
        : await api.saveRule(payload);

      if (response.status === "error") {
        onError(
          response.message ?? "Operation failed",
          (response as { errorMessages?: string[] }).errorMessages
        );
      } else {
        onSuccess(
          isUpdateMode
            ? "Rule updated successfully"
            : "Rule created successfully"
        );
        onOpenChange(false);
      }
    } catch (err) {
      onError(err instanceof Error ? err.message : "An unexpected error occurred");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>
            {isUpdateMode ? "Update Rule" : "Create Custom Tag Rule"}
          </DialogTitle>
          <DialogDescription>
            {isUpdateMode
              ? "Modify the assets and tags for this rule."
              : "Select a customer, then an IBX to filter assets and tags."}
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-6 py-4">
          {/* 1. Customer Selection — always visible */}
          <div className="space-y-2">
            <Label>Customer</Label>
            <TypeAheadCombobox
              placeholder="Search customer..."
              options={allCustomers}
              value={ucmId}
              onSelect={handleCustomerSelect}
              loading={isLoadingAllCustomers}
              disabled={isUpdateMode}
              emptyMessage="No customers found"
            />
            {errors.customer && (
              <p className="text-sm text-destructive">{errors.customer}</p>
            )}
          </div>

          {/* 2. IBX Selection — visible after Customer */}
          {ucmId && (
            <div className="space-y-2">
              <Label htmlFor="ibx">IBX</Label>
              <IbxSelect
                options={ibxList}
                value={ibx}
                onValueChange={handleIbxChange}
                disabled={isUpdateMode}
                disabledReason={
                  isUpdateMode
                    ? "Cannot change IBX when editing a rule"
                    : undefined
                }
                loading={ibxListLoading}
              />
              {errors.ibx && (
                <p className="text-sm text-destructive">{errors.ibx}</p>
              )}
            </div>
          )}

          {/* 3. Asset Selection — visible after IBX, filtered by IBX */}
          {ibx && (
            <div className="space-y-2">
              <Label>Assets</Label>
              <MultiSelectCombobox
                items={assets}
                selectedIds={assetIds}
                onSelectionChange={handleAssetSelectionChange}
                placeholder="Search and select assets..."
                emptyMessage="No assets found for this IBX"
                loading={isLoadingAssets}
              />
              {errors.assets && (
                <p className="text-sm text-destructive">{errors.assets}</p>
              )}
            </div>
          )}

          {/* 4. Tag Selection — visible after at least one asset */}
          {assetIds.length > 0 && (
            <div className="space-y-2">
              <Label>Tags</Label>
              <MultiSelectCombobox
                items={tags}
                selectedIds={tagIds}
                onSelectionChange={handleTagSelectionChange}
                onOpenChange={(isOpen) => { if (isOpen) handleTagFieldFocus(); }}
                placeholder="Search and select tags..."
                emptyMessage="No tags found"
                loading={isLoadingTags}
              />
              {errors.tags && (
                <p className="text-sm text-destructive">{errors.tags}</p>
              )}
            </div>
          )}

          {/* Inline duplicate warning */}
          {isDuplicate && (
            <div className="rounded-md border border-destructive/50 bg-destructive/10 p-3 text-sm text-destructive">
              This rule already exists. Please modify the selections.
            </div>
          )}
        </div>

        <DialogFooter>
          <Button
            variant="outline"
            onClick={() => onOpenChange(false)}
            disabled={isSubmitting}
          >
            Cancel
          </Button>
          <Button onClick={handleSubmit} disabled={isSubmitting || isDuplicate}>
            {isSubmitting && <Spinner className="mr-2" />}
            {isUpdateMode ? "Update Rule" : "Create Rule"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
