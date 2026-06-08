import { useCallback, useMemo, useReducer, useRef } from "react";
import type { Rule, PaginatedRequest } from "@/types";
import * as api from "@/lib/api";

interface RulesState {
  rules: Rule[];
  totalCount: number;
  isLoading: boolean;
  error: string | null;
  draw: number;
  page: number;
  pageSize: number;
  sortBy: string;
  sortOrder: "asc" | "desc";
  search: string;
  customerFilter: string;
  ibxFilter: string;
}

type Action =
  | { type: "FETCH_START" }
  | { type: "FETCH_SUCCESS"; rules: Rule[]; totalCount: number; draw: number }
  | { type: "FETCH_ERROR"; error: string }
  | { type: "SET_PAGE"; page: number }
  | { type: "SET_PAGE_SIZE"; pageSize: number }
  | { type: "SET_SORT"; sortBy: string; sortOrder: "asc" | "desc" }
  | { type: "SET_SEARCH"; search: string }
  | { type: "SET_CUSTOMER_FILTER"; customerFilter: string }
  | { type: "SET_IBX_FILTER"; ibxFilter: string }
  | { type: "REMOVE_RULE"; ruleId: string };

function reducer(state: RulesState, action: Action): RulesState {
  switch (action.type) {
    case "FETCH_START":
      return { ...state, isLoading: true, error: null };
    case "FETCH_SUCCESS":
      return {
        ...state,
        isLoading: false,
        rules: action.rules,
        totalCount: action.totalCount,
        draw: action.draw,
      };
    case "FETCH_ERROR":
      return { ...state, isLoading: false, error: action.error };
    case "SET_PAGE":
      return { ...state, page: action.page };
    case "SET_PAGE_SIZE":
      return { ...state, pageSize: action.pageSize, page: 0 };
    case "SET_SORT":
      return { ...state, sortBy: action.sortBy, sortOrder: action.sortOrder, page: 0 };
    case "SET_SEARCH":
      return { ...state, search: action.search, page: 0 };
    case "SET_CUSTOMER_FILTER":
      return { ...state, customerFilter: action.customerFilter, page: 0 };
    case "SET_IBX_FILTER":
      return { ...state, ibxFilter: action.ibxFilter, page: 0 };
    case "REMOVE_RULE":
      return {
        ...state,
        rules: state.rules.filter((r) => r.ruleId !== action.ruleId),
        totalCount: state.totalCount - 1,
      };
  }
}

const initialState: RulesState = {
  rules: [],
  totalCount: 0,
  isLoading: false,
  error: null,
  draw: 0,
  page: 0,
  pageSize: 10,
  sortBy: "uploadedOn",
  sortOrder: "desc",
  search: "",
  customerFilter: "",
  ibxFilter: "",
};

interface GlobalFilters {
  ibx?: string;
  region?: string;
  metro?: string;
  country?: string;
}

const EMPTY_FILTERS: GlobalFilters = {};

export function useCustomTagRules(globalFilters: GlobalFilters = EMPTY_FILTERS) {
  const [state, dispatch] = useReducer(reducer, initialState);
  const drawRef = useRef(0);

  // Stabilize globalFilters reference to prevent infinite re-renders
  const filtersKey = JSON.stringify(globalFilters);
  const stableFilters = useMemo(() => globalFilters, [filtersKey]);

  const fetchRules = useCallback(
    async (
      pageOverride?: number,
      pageSizeOverride?: number,
      sortByOverride?: string,
      sortOrderOverride?: "asc" | "desc"
    ) => {
      const nextDraw = ++drawRef.current;
      dispatch({ type: "FETCH_START" });

      const params: PaginatedRequest = {
        draw: nextDraw,
        limit: pageSizeOverride ?? state.pageSize,
        startRecord:
          (pageOverride ?? state.page) * (pageSizeOverride ?? state.pageSize),
        sortBy: sortByOverride ?? state.sortBy,
        sortOrder: sortOrderOverride ?? state.sortOrder,
        search: state.search || undefined,
        customerName: state.customerFilter || undefined,
        ibx: state.ibxFilter || stableFilters.ibx || undefined,
        ...Object.fromEntries(
          Object.entries(stableFilters).filter(([k]) => k !== "ibx")
        ),
      };

      try {
        const response = await api.fetchRules(params);
        // Ignore stale responses
        if (response.draw !== drawRef.current) return;
        dispatch({
          type: "FETCH_SUCCESS",
          rules: response.data,
          totalCount: response.recordsFiltered,
          draw: response.draw,
        });
      } catch (err) {
        dispatch({
          type: "FETCH_ERROR",
          error: err instanceof Error ? err.message : "Failed to fetch rules",
        });
      }
    },
    [state.page, state.pageSize, state.sortBy, state.sortOrder, state.search, state.customerFilter, state.ibxFilter, stableFilters]
  );

  const setPage = useCallback((page: number) => {
    dispatch({ type: "SET_PAGE", page });
  }, []);

  const setPageSize = useCallback((pageSize: number) => {
    dispatch({ type: "SET_PAGE_SIZE", pageSize });
  }, []);

  const setSort = useCallback(
    (sortBy: string, sortOrder: "asc" | "desc") => {
      dispatch({ type: "SET_SORT", sortBy, sortOrder });
    },
    []
  );

  const setSearch = useCallback((search: string) => {
    dispatch({ type: "SET_SEARCH", search });
  }, []);

  const setCustomerFilter = useCallback((customerFilter: string) => {
    dispatch({ type: "SET_CUSTOMER_FILTER", customerFilter });
  }, []);

  const setIbxFilter = useCallback((ibxFilter: string) => {
    dispatch({ type: "SET_IBX_FILTER", ibxFilter });
  }, []);

  const removeRule = useCallback(
    async (ruleId: string) => {
      // Optimistic removal
      dispatch({ type: "REMOVE_RULE", ruleId });
      try {
        await api.deleteRule(ruleId);
      } catch {
        // Refetch on failure to restore
        fetchRules();
        throw new Error("Failed to delete rule");
      }
    },
    [fetchRules]
  );

  return {
    ...state,
    fetchRules,
    setPage,
    setPageSize,
    setSort,
    setSearch,
    setCustomerFilter,
    setIbxFilter,
    removeRule,
  };
}
