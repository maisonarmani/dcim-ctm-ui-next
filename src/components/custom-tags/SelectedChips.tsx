import { X } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";

interface SelectedChipsProps {
  items: string[];
  onRemove: (index: number) => void;
  onClearAll?: () => void;
  label?: string;
  maxVisible?: number;
}

export function SelectedChips({
  items,
  onRemove,
  onClearAll,
  label,
  maxVisible = 10,
}: SelectedChipsProps) {
  if (items.length === 0) return null;

  const visible = items.slice(0, maxVisible);
  const hiddenCount = items.length - maxVisible;

  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between">
        {label && (
          <span className="text-xs text-muted-foreground">
            {items.length} {label} selected
          </span>
        )}
        {onClearAll && items.length > 2 && (
          <Button
            variant="ghost"
            size="sm"
            className="h-6 px-2 text-xs text-muted-foreground"
            onClick={onClearAll}
          >
            Clear all
          </Button>
        )}
      </div>
      <div className="flex flex-wrap gap-1.5">
        {visible.map((item, index) => (
          <Badge
            key={`${item}-${index}`}
            variant="secondary"
            className="gap-1 pr-1 transition-all"
          >
            <span className="max-w-[150px] truncate">{item}</span>
            <button
              type="button"
              className="ml-0.5 rounded-full p-0.5 hover:bg-muted-foreground/20 focus:outline-none focus:ring-1 focus:ring-ring"
              onClick={() => onRemove(index)}
              aria-label={`Remove ${item}`}
            >
              <X className="h-3 w-3" />
            </button>
          </Badge>
        ))}
        {hiddenCount > 0 && (
          <Badge variant="outline" className="text-muted-foreground">
            +{hiddenCount} more
          </Badge>
        )}
      </div>
    </div>
  );
}
