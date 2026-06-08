import { useCallback, useEffect, useState } from "react";
import type { IBX, Rule } from "@/types";
import * as api from "@/lib/api";
import { Plus } from "lucide-react";
import { Toaster, toast } from "sonner";
import { Button } from "@/components/ui/button";
import { TooltipProvider } from "@/components/ui/tooltip";
import { CreateRuleDialog } from "./CreateRuleDialog";
import { RulesTable } from "./RulesTable";

export function CustomTagsPage() {
  // IBX list (global)
  const [ibxList, setIbxList] = useState<IBX[]>([]);
  const [ibxListLoading, setIbxListLoading] = useState(true);

  // Dialog state
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingRule, setEditingRule] = useState<Rule | null>(null);

  // For duplicate checking
  const [existingRules, setExistingRules] = useState<Rule[]>([]);

  // Track table refresh key
  const [tableKey, setTableKey] = useState(0);

  // Load IBX list on mount
  useEffect(() => {
    api
      .fetchIBXList()
      .then(setIbxList)
      .catch(() => toast.error("Failed to load IBX list"))
      .finally(() => setIbxListLoading(false));
  }, []);

  // Open create dialog
  const handleCreate = useCallback(() => {
    setEditingRule(null);
    setDialogOpen(true);
  }, []);

  // Open edit dialog
  const handleEdit = useCallback((rule: Rule) => {
    setEditingRule(rule);
    setDialogOpen(true);
  }, []);

  // On create/update success
  const handleSuccess = useCallback((message: string) => {
    toast.success(message);
    setTableKey((k) => k + 1); // Trigger table refresh
  }, []);

  // On create/update error
  const handleError = useCallback(
    (message: string, details?: string[]) => {
      toast.error(message, {
        description: details?.length
          ? details.join("; ")
          : undefined,
        duration: Infinity,
      });
    },
    []
  );

  return (
    <TooltipProvider>
      <div className="min-h-screen bg-background">
        {/* Page header */}
        <header className="border-b bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60 sticky top-0 z-40">
          <div className="container mx-auto flex h-16 items-center justify-between px-4">
            <div>
              <nav className="text-sm text-muted-foreground mb-0.5">
                <span>DCIM</span>
                <span className="mx-1.5">/</span>
                <span>CTM</span>
                <span className="mx-1.5">/</span>
                <span className="text-foreground font-medium">Custom Tags</span>
              </nav>
              <h1 className="text-xl font-semibold tracking-tight">
                Custom Tags
              </h1>
            </div>
            <Button onClick={handleCreate}>
              <Plus className="mr-2 h-4 w-4" />
              Create Rule
            </Button>
          </div>
        </header>

        {/* Main content */}
        <main className="container mx-auto px-4 py-6">
          <RulesTable
            key={tableKey}
            onEditRule={handleEdit}
            onDeleteSuccess={(msg) => toast.success(msg)}
            onDeleteError={(msg) => toast.error(msg)}
            onImportSuccess={(msg) => {
              toast.success(msg);
              setTableKey((k) => k + 1);
            }}
            onImportError={(msg) => toast.error(msg)}
            onRulesFetched={setExistingRules}
          />
        </main>

        {/* Create/Edit dialog */}
        <CreateRuleDialog
          open={dialogOpen}
          onOpenChange={setDialogOpen}
          ibxList={ibxList}
          ibxListLoading={ibxListLoading}
          existingRules={existingRules}
          editingRule={editingRule}
          onSuccess={handleSuccess}
          onError={handleError}
        />

        {/* Toast container */}
        <Toaster richColors position="top-right" />
      </div>
    </TooltipProvider>
  );
}
