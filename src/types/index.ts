export interface IBX {
  id: string;
  name: string;
}

export interface Customer {
  id: string;
  name: string;
}

export interface Asset {
  id: string;
  name: string;
}

export interface Tag {
  id: string;
  name: string;
}

export interface Rule {
  ruleId: string;
  ibx: string;
  customerName: string;
  ucmId: string;
  assetIds: string[];
  tagIds: string[];
  uploadedOn: string;
  rule?: string;
}

export interface RuleDetail {
  assetId: string;
  tagId: string;
  ibx: string;
  uploadedOn: string;
}

export interface RuleFormData {
  ibx: string;
  ucmId: string;
  customerName: string;
  assetIds: string[];
  tagIds: string[];
}

export interface PaginatedRequest {
  draw: number;
  limit: number;
  startRecord: number;
  sortOrder: "asc" | "desc";
  sortBy: string;
  search?: string;
  customerName?: string;
  ibx?: string;
  region?: string;
  metro?: string;
  country?: string;
}

export interface PaginatedResponse<T> {
  draw: number;
  recordsTotal: number;
  recordsFiltered: number;
  data: T[];
}

export interface GlobalContext {
  ibx: string;
  region: string;
  metro: string;
  country: string;
  timezone: string;
}
