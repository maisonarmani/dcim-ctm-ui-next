import {
  useCallback,
  useDeferredValue,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { useVirtualizer } from "@tanstack/react-virtual";
import { Check, ChevronsUpDown, Search, X } from "lucide-react";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

interface Item {
  id: string;
  name: string;
}

interface MultiSelectComboboxProps {
  /** Full list of available items */
  items: Item[];
  /** Currently selected item IDs */
  selectedIds: string[];
  /** Called with the new full set of selected IDs */
  onSelectionChange: (ids: string[]) => void;
  /** Placeholder text for the search input */
  placeholder?: string;
  /** Label shown above the chip count */
  label?: string;
  /** Message when no items match filter */
  emptyMessage?: string;
  /** Whether the component is in a loading state */
  loading?: boolean;
  /** Whether the component is disabled */
  disabled?: boolean;
  /** Max chips to show before "+N more" */
  maxChips?: number;
  /** Called when the popover opens or closes */
  onOpenChange?: (open: boolean) => void;
}

const ITEM_HEIGHT = 32;
const MAX_VISIBLE_ITEMS = 8;

export function MultiSelectCombobox({
  items,
  selectedIds,
  onSelectionChange,
  placeholder = "Search...",
  emptyMessage = "No items found",
  loading = false,
  disabled = false,
  maxChips = 5,
  onOpenChange: onOpenChangeProp,
}: MultiSelectComboboxProps) {
  const [open, setOpen] = useState(false);
  const [search, setSearch] = useState("");
  const deferredSearch = useDeferredValue(search);
  const inputRef = useRef<HTMLInputElement>(null);
  const listRef = useRef<HTMLDivElement>(null);

  // Build a set for O(1) selection lookup
  const selectedSet = useMemo(() => new Set(selectedIds), [selectedIds]);

  // Filter items by search term
  const filtered = useMemo(() => {
    if (!deferredSearch) return items;
    const lower = deferredSearch.toLowerCase();
    return items.filter((item) => item.name.toLowerCase().includes(lower));
  }, [items, deferredSearch]);

  // Sort: selected items first, then alphabetical
  const sorted = useMemo(() => {
    return [...filtered].sort((a, b) => {
      const aSelected = selectedSet.has(a.id) ? 0 : 1;
      const bSelected = selectedSet.has(b.id) ? 0 : 1;
      if (aSelected !== bSelected) return aSelected - bSelected;
      return a.name.localeCompare(b.name);
    });
  }, [filtered, selectedSet]);

  // Virtualizer for the list
  const virtualizer = useVirtualizer({
    count: sorted.length,
    getScrollElement: () => listRef.current,
    estimateSize: () => ITEM_HEIGHT,
    overscan: 5,
  });

  // Re-measure when popover opens (scroll element mounts after PopoverContent)
  useEffect(() => {
    if (open) {
      const frame = requestAnimationFrame(() => {
        virtualizer.measure();
      });
      return () => cancelAnimationFrame(frame);
    }
  }, [open, virtualizer]);

  const toggleItem = useCallback(
    (id: string) => {
      if (selectedSet.has(id)) {
        onSelectionChange(selectedIds.filter((sid) => sid !== id));
      } else {
        onSelectionChange([...selectedIds, id]);
      }
    },
    [selectedIds, selectedSet, onSelectionChange]
  );

  const removeItem = useCallback(
    (id: string) => {
      onSelectionChange(selectedIds.filter((sid) => sid !== id));
    },
    [selectedIds, onSelectionChange]
  );

  // Resolve selected IDs to names for chips
  const selectedItems = useMemo(() => {
    const map = new Map(items.map((i) => [i.id, i]));
    return selectedIds.map((id) => map.get(id) ?? { id, name: id });
  }, [selectedIds, items]);

  const visibleChips = selectedItems.slice(0, maxChips);
  const hiddenCount = selectedItems.length - maxChips;

  return (
    <div className="space-y-2">
      <Popover open={open} onOpenChange={(v) => { setOpen(v); onOpenChangeProp?.(v); }}>
        <PopoverTrigger asChild>
          <Button
            variant="outline"
            role="combobox"
            aria-expanded={open}
            disabled={disabled || loading}
            className="w-full justify-between font-normal"
          >
            <span className="truncate text-muted-foreground">
              {selectedIds.length > 0
                ? `${selectedIds.length} selected`
                : placeholder}
            </span>
            <ChevronsUpDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />
          </Button>
        </PopoverTrigger>
        <PopoverContent
          className="w-[var(--radix-popover-trigger-width)] p-0"
          onOpenAutoFocus={(e) => {
            e.preventDefault();
            inputRef.current?.focus();
          }}
        >
          {/* Search input */}
          <div className="flex items-center border-b px-3 py-2">
            <Search className="mr-2 h-4 w-4 shrink-0 opacity-50" />
            <input
              ref={inputRef}
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder={placeholder}
              className="flex-1 bg-transparent text-sm outline-none placeholder:text-muted-foreground"
            />
            {search && (
              <button
                type="button"
                onClick={() => setSearch("")}
                className="ml-1 rounded p-0.5 hover:bg-muted"
              >
                <X className="h-3 w-3" />
              </button>
            )}
          </div>

          {/* Virtualized list */}
          {sorted.length === 0 ? (
            <div className="py-6 text-center text-sm text-muted-foreground">
              {loading ? "Loading..." : emptyMessage}
            </div>
          ) : (
            <div
              ref={listRef}
              className="overflow-y-auto overscroll-contain"
              style={{
                height: Math.min(
                  sorted.length * ITEM_HEIGHT,
                  MAX_VISIBLE_ITEMS * ITEM_HEIGHT
                ),
              }}
            >
              <div
                className="relative w-full"
                style={{ height: virtualizer.getTotalSize() }}
              >
                {virtualizer.getVirtualItems().map((virtualRow) => {
                  const item = sorted[virtualRow.index];
                  const isSelected = selectedSet.has(item.id);
                  return (
                    <button
                      key={item.id}
                      type="button"
                      className={cn(
                        "absolute left-0 top-0 flex w-full cursor-pointer items-center gap-2 px-3 text-sm outline-none transition-colors hover:bg-accent hover:text-accent-foreground focus-visible:bg-accent focus-visible:text-accent-foreground",
                        isSelected && "font-medium"
                      )}
                      style={{
                        height: virtualRow.size,
                        transform: `translateY(${virtualRow.start}px)`,
                      }}
                      onClick={() => toggleItem(item.id)}
                    >
                      <div
                        className={cn(
                          "flex h-4 w-4 shrink-0 items-center justify-center rounded-sm border",
                          isSelected
                            ? "border-primary bg-primary text-primary-foreground"
                            : "border-muted-foreground/30"
                        )}
                      >
                        {isSelected && <Check className="h-3 w-3" />}
                      </div>
                      <span className="truncate">{item.name}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* Footer with count */}
          {items.length > 0 && (
            <div className="border-t px-3 py-1.5 text-xs text-muted-foreground">
              {sorted.length} of {items.length} items
              {selectedIds.length > 0 && ` · ${selectedIds.length} selected`}
            </div>
          )}
        </PopoverContent>
      </Popover>

      {/* Selected chips */}
      {selectedItems.length > 0 && (
        <div className="flex flex-wrap gap-1">
          {visibleChips.map((item) => (
            <Badge
              key={item.id}
              variant="secondary"
              className="gap-1 pr-1 text-xs"
            >
              <span className="max-w-[120px] truncate">{item.name}</span>
              <button
                type="button"
                onClick={() => removeItem(item.id)}
                className="ml-0.5 rounded-full p-0.5 hover:bg-muted-foreground/20"
                aria-label={`Remove ${item.name}`}
              >
                <X className="h-3 w-3" />
              </button>
            </Badge>
          ))}
          {hiddenCount > 0 && (
            <Badge variant="outline" className="text-xs text-muted-foreground">
              +{hiddenCount} more
            </Badge>
          )}
          {selectedIds.length > 2 && (
            <Button
              variant="ghost"
              size="sm"
              className="h-6 px-2 text-xs text-muted-foreground"
              onClick={() => onSelectionChange([])}
            >
              Clear all
            </Button>
          )}
        </div>
      )}
    </div>
  );
}
