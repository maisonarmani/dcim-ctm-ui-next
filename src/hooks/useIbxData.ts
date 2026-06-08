import { useCallback, useEffect, useRef, useState } from "react";
import type { Customer, Asset, Tag } from "@/types";
import * as api from "@/lib/api";

interface IbxDataState {
  customers: Customer[];
  assets: Asset[];
  tags: Tag[];
  isLoadingCustomers: boolean;
  isLoadingAssets: boolean;
  isLoadingTags: boolean;
}

export function useIbxData(ibx: string | null) {
  const [state, setState] = useState<IbxDataState>({
    customers: [],
    assets: [],
    tags: [],
    isLoadingCustomers: false,
    isLoadingAssets: false,
    isLoadingTags: false,
  });

  // Cache per IBX to avoid refetching on dialog reopen
  const cache = useRef<
    Record<string, { customers: Customer[]; assets: Asset[] }>
  >({});

  useEffect(() => {
    if (!ibx) {
      setState((s) => ({
        ...s,
        customers: [],
        assets: [],
        tags: [],
      }));
      return;
    }

    const cached = cache.current[ibx];
    if (cached) {
      setState((s) => ({
        ...s,
        customers: cached.customers,
        assets: cached.assets,
        tags: [],
        isLoadingCustomers: false,
        isLoadingAssets: false,
      }));
      return;
    }

    let cancelled = false;

    setState((s) => ({
      ...s,
      customers: [],
      assets: [],
      tags: [],
      isLoadingCustomers: true,
      isLoadingAssets: true,
    }));

    // Fetch customers and assets in parallel
    Promise.all([api.fetchCustomers(ibx), api.fetchAssets(ibx)])
      .then(([customers, assets]) => {
        if (cancelled) return;
        cache.current[ibx] = { customers, assets };
        setState((s) => ({
          ...s,
          customers,
          assets,
          isLoadingCustomers: false,
          isLoadingAssets: false,
        }));
      })
      .catch(() => {
        if (cancelled) return;
        setState((s) => ({
          ...s,
          isLoadingCustomers: false,
          isLoadingAssets: false,
        }));
      });

    return () => {
      cancelled = true;
    };
  }, [ibx]);

  const fetchTags = useCallback(
    async (assetIds: string[]) => {
      if (!ibx || assetIds.length === 0) return;

      setState((s) => ({ ...s, isLoadingTags: true }));
      try {
        const tags = await api.fetchTags(ibx, assetIds);
        setState((s) => ({ ...s, tags, isLoadingTags: false }));
      } catch {
        setState((s) => ({ ...s, isLoadingTags: false }));
      }
    },
    [ibx]
  );

  const clearTags = useCallback(() => {
    setState((s) => ({ ...s, tags: [] }));
  }, []);

  return { ...state, fetchTags, clearTags };
}
