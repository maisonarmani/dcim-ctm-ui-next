import { useMemo, useState } from "react";
import { Check, ChevronsUpDown } from "lucide-react";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from "@/components/ui/command";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { Spinner } from "@/components/ui/skeleton";
import { Badge } from "@/components/ui/badge";

export interface ComboboxOption {
  id: string;
  name: string;
}

interface SingleSelectProps {
  multiSelect?: false;
  value: string | null;
  selectedIds?: never;
  onSelect: (value: string, item: ComboboxOption) => void;
  onMultiSelect?: never;
}

interface MultiSelectProps {
  multiSelect: true;
  value?: never;
  selectedIds: string[];
  onSelect?: never;
  onMultiSelect: (ids: string[], items: ComboboxOption[]) => void;
}

type TypeAheadComboboxProps = {
  placeholder?: string;
  options: ComboboxOption[];
  loading?: boolean;
  disabled?: boolean;
  emptyMessage?: string;
} & (SingleSelectProps | MultiSelectProps);

export function TypeAheadCombobox(props: TypeAheadComboboxProps) {
  const {
    placeholder = "Search...",
    options,
    loading = false,
    disabled = false,
    emptyMessage = "No results found.",
    multiSelect,
  } = props;

  const [open, setOpen] = useState(false);
  const [pendingIds, setPendingIds] = useState<Set<string>>(new Set());

  // Detect duplicate names to show ID disambiguation
  const duplicateNames = useMemo(() => {
    const nameCount = new Map<string, number>();
    for (const opt of options) {
      nameCount.set(opt.name, (nameCount.get(opt.name) ?? 0) + 1);
    }
    const dupes = new Set<string>();
    for (const [name, count] of nameCount) {
      if (count > 1) dupes.add(name);
    }
    return dupes;
  }, [options]);

  const displayLabel = (opt: ComboboxOption) =>
    duplicateNames.has(opt.name) ? `${opt.name} (${opt.id})` : opt.name;

  // Single-select: find selected item for display
  const selectedItem = !multiSelect
    ? options.find((o) => o.id === props.value)
    : undefined;

  const handleOpenChange = (nextOpen: boolean) => {
    if (!nextOpen && multiSelect && pendingIds.size > 0) {
      // Commit pending selections on close
      const items = options.filter((o) => pendingIds.has(o.id));
      props.onMultiSelect([...pendingIds], items);
      setPendingIds(new Set());
    }
    if (nextOpen && multiSelect) {
      setPendingIds(new Set());
    }
    setOpen(nextOpen);
  };

  const togglePending = (id: string) => {
    setPendingIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) {
        next.delete(id);
      } else {
        next.add(id);
      }
      return next;
    });
  };

  // Build trigger label
  let triggerLabel: React.ReactNode;
  if (multiSelect) {
    if (pendingIds.size > 0) {
      triggerLabel = (
        <span className="flex items-center gap-1.5">
          <Badge variant="secondary" className="text-xs py-0 px-1.5">
            {pendingIds.size} selected
          </Badge>
          <span className="text-muted-foreground text-sm">
            (close to add)
          </span>
        </span>
      );
    } else {
      triggerLabel = (
        <span className="text-muted-foreground">{placeholder}</span>
      );
    }
  } else {
    triggerLabel = selectedItem ? (
      <span className="truncate">{displayLabel(selectedItem)}</span>
    ) : (
      <span className="text-muted-foreground">{placeholder}</span>
    );
  }

  return (
    <Popover open={open} onOpenChange={handleOpenChange}>
      <PopoverTrigger asChild>
        <Button
          variant="outline"
          role="combobox"
          aria-expanded={open}
          className="w-full justify-between font-normal"
          disabled={disabled}
        >
          {triggerLabel}
          {loading ? (
            <Spinner className="ml-2 shrink-0" />
          ) : (
            <ChevronsUpDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />
          )}
        </Button>
      </PopoverTrigger>
      <PopoverContent className="w-[var(--radix-popover-trigger-width)] p-0">
        <Command>
          <CommandInput placeholder={placeholder} />
          <CommandList>
            <CommandEmpty>{emptyMessage}</CommandEmpty>
            <CommandGroup>
              {options.map((opt) => {
                const isChecked = multiSelect
                  ? pendingIds.has(opt.id) || props.selectedIds.includes(opt.id)
                  : props.value === opt.id;
                const isPending = multiSelect && pendingIds.has(opt.id);
                const isAlreadySelected =
                  multiSelect && props.selectedIds.includes(opt.id);

                return (
                  <CommandItem
                    key={opt.id}
                    value={displayLabel(opt)}
                    onSelect={() => {
                      if (multiSelect) {
                        if (!isAlreadySelected) {
                          togglePending(opt.id);
                        }
                      } else {
                        props.onSelect(opt.id, opt);
                        setOpen(false);
                      }
                    }}
                    disabled={isAlreadySelected}
                    className={cn(isAlreadySelected && "opacity-50")}
                  >
                    <Check
                      className={cn(
                        "mr-2 h-4 w-4",
                        isChecked || isPending ? "opacity-100" : "opacity-0"
                      )}
                    />
                    {displayLabel(opt)}
                    {isAlreadySelected && (
                      <span className="ml-auto text-xs text-muted-foreground">
                        added
                      </span>
                    )}
                  </CommandItem>
                );
              })}
            </CommandGroup>
          </CommandList>
        </Command>
      </PopoverContent>
    </Popover>
  );
}
