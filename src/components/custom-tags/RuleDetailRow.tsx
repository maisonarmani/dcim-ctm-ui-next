import { useEffect, useMemo, useState } from "react";
import type { RuleDetail } from "@/types";
import * as api from "@/lib/api";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Button } from "@/components/ui/button";
import { format } from "date-fns";
import { cn } from "@/lib/utils";
import { ChevronDown, ChevronUp } from "lucide-react";

const COLLAPSED_LIMIT = 12;

interface RuleDetailRowProps {
  ruleId: string;
  assetSearch?: string;
  tagSearch?: string;
}

export function RuleDetailRow({ ruleId, assetSearch, tagSearch }: RuleDetailRowProps) {
  const [details, setDetails] = useState<RuleDetail[]>([]);
  const [loading, setLoading] = useState(true);
  const [showAllAssets, setShowAllAssets] = useState(false);
  const [showAllTags, setShowAllTags] = useState(false);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);

    api
      .fetchRuleDetail(ruleId)
      .then((data) => {
        if (!cancelled) {
          setDetails(data);
          setLoading(false);
        }
      })
      .catch(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [ruleId]);

  // All hooks must be called before any early return
  const aq = assetSearch?.toLowerCase() ?? "";
  const tq = tagSearch?.toLowerCase() ?? "";
  const isAssetMatch = (value: string) => aq && value.toLowerCase().includes(aq);
  const isTagMatch = (value: string) => tq && value.toLowerCase().includes(tq);

  const sortedAssets = useMemo(() => {
    const all = [...new Set(details.map((d) => d.assetId))];
    if (!aq) return all.sort();
    return all.sort((a, b) => {
      const am = isAssetMatch(a) ? 0 : 1;
      const bm = isAssetMatch(b) ? 0 : 1;
      return am - bm || a.localeCompare(b);
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [details, aq]);

  const sortedTags = useMemo(() => {
    const all = [...new Set(details.map((d) => d.tagId))];
    if (!tq) return all.sort();
    return all.sort((a, b) => {
      const am = isTagMatch(a) ? 0 : 1;
      const bm = isTagMatch(b) ? 0 : 1;
      return am - bm || a.localeCompare(b);
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [details, tq]);

  if (loading) {
    return (
      <div className="space-y-3 p-4">
        <Skeleton className="h-4 w-48" />
        <div className="grid grid-cols-2 gap-2">
          {Array.from({ length: 4 }).map((_, i) => (
            <Skeleton key={i} className="h-8 w-full" />
          ))}
        </div>
      </div>
    );
  }

  if (details.length === 0) {
    return (
      <div className="p-4 text-sm text-muted-foreground">
        No detail records found for this rule.
      </div>
    );
  }

  const assetCount = sortedAssets.length;
  const tagCount = sortedTags.length;

  const assetMatchCount = aq ? sortedAssets.filter(isAssetMatch).length : 0;
  const tagMatchCount = tq ? sortedTags.filter(isTagMatch).length : 0;

  const assetsToShow =
    showAllAssets || aq ? sortedAssets : sortedAssets.slice(0, COLLAPSED_LIMIT);
  const tagsToShow =
    showAllTags || tq ? sortedTags : sortedTags.slice(0, COLLAPSED_LIMIT);

  const hiddenAssetCount = sortedAssets.length - COLLAPSED_LIMIT;
  const hiddenTagCount = sortedTags.length - COLLAPSED_LIMIT;

  return (
    <div className="rounded-md border bg-muted/30 p-6 space-y-4">
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div>
          <h4 className="text-sm font-medium text-muted-foreground mb-2">
            Assets ({assetCount})
            {assetMatchCount > 0 && (
              <span className="ml-2 rounded-full bg-primary px-1.5 py-0.5 text-[10px] font-semibold text-primary-foreground">
                {assetMatchCount} {assetMatchCount === 1 ? "match" : "matches"}
              </span>
            )}
          </h4>
          <div className="flex flex-wrap gap-1.5 max-h-48 overflow-y-auto p-1">
            {assetsToShow.map((assetId) => (
              <Badge
                key={assetId}
                variant="secondary"
                className={cn(
                  "text-xs py-0 px-1.5",
                  isAssetMatch(assetId) &&
                    "ring-2 ring-primary bg-primary/10 text-primary font-semibold"
                )}
              >
                {assetId}
                {isAssetMatch(assetId) && (
                  <span className="ml-1 text-[10px]">✓</span>
                )}
              </Badge>
            ))}
          </div>
          {!aq && hiddenAssetCount > 0 && (
            <Button
              variant="ghost"
              size="sm"
              className="mt-1.5 h-7 text-xs text-muted-foreground"
              onClick={() => setShowAllAssets((v) => !v)}
            >
              {showAllAssets ? (
                <>
                  <ChevronUp className="mr-1 h-3 w-3" /> Show less
                </>
              ) : (
                <>
                  <ChevronDown className="mr-1 h-3 w-3" /> Show {hiddenAssetCount} more
                </>
              )}
            </Button>
          )}
        </div>
        <div>
          <h4 className="text-sm font-medium text-muted-foreground mb-2">
            Tags ({tagCount})
            {tagMatchCount > 0 && (
              <span className="ml-2 rounded-full bg-primary px-1.5 py-0.5 text-[10px] font-semibold text-primary-foreground">
                {tagMatchCount} {tagMatchCount === 1 ? "match" : "matches"}
              </span>
            )}
          </h4>
          <div className="flex flex-wrap gap-1.5 max-h-48 overflow-y-auto p-1">
            {tagsToShow.map((tagId) => (
              <Badge
                key={tagId}
                variant="outline"
                className={cn(
                  "text-xs py-0 px-1.5",
                  isTagMatch(tagId) &&
                    "ring-2 ring-primary bg-primary/10 text-primary font-semibold"
                )}
              >
                {tagId}
                {isTagMatch(tagId) && (
                  <span className="ml-1 text-[10px]">✓</span>
                )}
              </Badge>
            ))}
          </div>
          {!tq && hiddenTagCount > 0 && (
            <Button
              variant="ghost"
              size="sm"
              className="mt-1.5 h-7 text-xs text-muted-foreground"
              onClick={() => setShowAllTags((v) => !v)}
            >
              {showAllTags ? (
                <>
                  <ChevronUp className="mr-1 h-3 w-3" /> Show less
                </>
              ) : (
                <>
                  <ChevronDown className="mr-1 h-3 w-3" /> Show {hiddenTagCount} more
                </>
              )}
            </Button>
          )}
        </div>
      </div>
      {details[0]?.uploadedOn && (
        <p className="text-xs text-muted-foreground">
          Uploaded: {format(new Date(details[0].uploadedOn), "MMM d, yyyy h:mm a")}
        </p>
      )}
    </div>
  );
}
