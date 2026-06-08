import type {
  IBX,
  Customer,
  Asset,
  Tag,
  Rule,
  RuleDetail,
  RuleFormData,
  PaginatedRequest,
  PaginatedResponse,
} from "@/types";
import { sanitizeRecord } from "./sanitize";

const API_BASE = import.meta.env.VITE_API_BASE_URL ?? "";
const GIMS_BASE = import.meta.env.VITE_GIMS_BASE_URL ?? "/gims";

async function request<T>(
  url: string,
  options?: RequestInit
): Promise<T> {
  const res = await fetch(url, {
    headers: { "Content-Type": "application/json" },
    ...options,
  });
  if (!res.ok) {
    const body = await res.text().catch(() => "");
    throw new Error(body || `Request failed: ${res.status}`);
  }
  return res.json() as Promise<T>;
}

// --- IBX ---

export async function fetchIBXList(): Promise<IBX[]> {
  return request<IBX[]>(`${GIMS_BASE}/getIBXs`);
}

// --- Customers ---

export async function fetchAllCustomers(): Promise<Customer[]> {
  return request<Customer[]>(`${API_BASE}/getAllCustomers`);
}

export async function fetchCustomers(ibx: string): Promise<Customer[]> {
  return request<Customer[]>(
    `${API_BASE}/getCustomers?ibx=${encodeURIComponent(ibx)}`
  );
}

// --- Assets ---

export async function fetchAssets(ibx: string): Promise<Asset[]> {
  const response = await request<{ data: Asset[] }>(
    `${API_BASE}/getAssetIds?ibx=${encodeURIComponent(ibx)}`
  );
  return response.data;
}

// --- Tags ---

export async function fetchTags(
  ibx: string,
  assetIds: string[]
): Promise<Tag[]> {
  const tags = await request<Tag[]>(
    `${API_BASE}/getTagIds?ibx=${encodeURIComponent(ibx)}`,
    {
      method: "POST",
      body: JSON.stringify({ assetIds }),
    }
  );
  return tags.map((t) => sanitizeRecord(t, ["id", "name"]));
}

// --- Rules ---

export async function fetchRules(
  params: PaginatedRequest
): Promise<PaginatedResponse<Rule>> {
  const query = new URLSearchParams();
  query.set("draw", String(params.draw));
  query.set("limit", String(params.limit));
  query.set("startRecord", String(params.startRecord));
  query.set("sortOrder", params.sortOrder);
  query.set("sortBy", params.sortBy);
  if (params.search) query.set("search", params.search);
  if (params.customerName) query.set("customerName", params.customerName);
  if (params.ibx) query.set("ibx", params.ibx);
  if (params.region) query.set("region", params.region);
  if (params.metro) query.set("metro", params.metro);
  if (params.country) query.set("country", params.country);

  const response = await request<PaginatedResponse<Rule>>(
    `${GIMS_BASE}/getCustomTagRules?${query.toString()}`
  );

  response.data = response.data.map((rule) =>
    sanitizeRecord(rule, ["customerName"])
  );

  return response;
}

export async function fetchRuleDetail(
  ruleId: string
): Promise<RuleDetail[]> {
  return request<RuleDetail[]>(
    `${GIMS_BASE}/getCustomTagRuleDetail?ruleId=${encodeURIComponent(ruleId)}`
  );
}

export async function saveRule(data: RuleFormData): Promise<{ status: string; message?: string; errorMessages?: string[] }> {
  return request(`${GIMS_BASE}/saveCustomTagRule`, {
    method: "POST",
    body: JSON.stringify(data),
  });
}

export async function updateRule(
  ruleId: string,
  data: RuleFormData
): Promise<{ status: string; message?: string; errorMessages?: string[] }> {
  return request(`${GIMS_BASE}/updateCustomTagRule`, {
    method: "POST",
    body: JSON.stringify({ ...data, ruleId }),
  });
}

export async function deleteRule(
  ruleId: string
): Promise<{ status: string; message?: string }> {
  return request(`${GIMS_BASE}/deleteCustomTagRule?ruleId=${encodeURIComponent(ruleId)}`, {
    method: "DELETE",
  });
}
