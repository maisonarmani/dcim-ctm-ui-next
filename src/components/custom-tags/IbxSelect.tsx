import type { IBX } from "@/types";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { Spinner } from "@/components/ui/skeleton";

interface IbxSelectProps {
  options: IBX[];
  value: string | null;
  onValueChange: (value: string) => void;
  disabled?: boolean;
  disabledReason?: string;
  loading?: boolean;
  placeholder?: string;
}

export function IbxSelect({
  options,
  value,
  onValueChange,
  disabled = false,
  disabledReason,
  loading = false,
  placeholder = "Select IBX...",
}: IbxSelectProps) {
  const trigger = (
    <Select
      value={value ?? undefined}
      onValueChange={onValueChange}
      disabled={disabled || loading}
    >
      <SelectTrigger className="w-full">
        {loading ? (
          <div className="flex items-center gap-2">
            <Spinner />
            <span className="text-muted-foreground">Loading...</span>
          </div>
        ) : (
          <SelectValue placeholder={placeholder} />
        )}
      </SelectTrigger>
      <SelectContent>
        {options.map((ibx) => (
          <SelectItem key={ibx.id} value={ibx.id}>
            {ibx.name || ibx.id}
          </SelectItem>
        ))}
        {options.length === 0 && !loading && (
          <div className="py-6 text-center text-sm text-muted-foreground">
            No IBX options available
          </div>
        )}
      </SelectContent>
    </Select>
  );

  if (disabled && disabledReason) {
    return (
      <Tooltip>
        <TooltipTrigger asChild>{trigger}</TooltipTrigger>
        <TooltipContent>
          <p>{disabledReason}</p>
        </TooltipContent>
      </Tooltip>
    );
  }

  return trigger;
}
