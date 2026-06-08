import { http, HttpResponse, delay } from "msw";
import {
  mockIbxList,
  allCustomers,
  mockCustomers,
  mockAssets,
  mockTags,
  mockRules,
  addRule,
  updateMockRule,
  deleteMockRule,
  generateRuleDetails,
} from "./data";

// Simulate realistic network latency (200-500ms)
const LATENCY = { min: 200, max: 500 };
const simulateDelay = () => delay(LATENCY.min + Math.random() * (LATENCY.max - LATENCY.min));

export const handlers = [
  // ===== GET /gims/getIBXs =====
  http.get("*/gims/getIBXs", async () => {
    await simulateDelay();
    return HttpResponse.json(mockIbxList);
  }),

  // ===== GET /getAllCustomers =====
  http.get("*/getAllCustomers", async () => {
    await simulateDelay();
    return HttpResponse.json(allCustomers);
  }),

  // ===== GET /getCustomers?ibx= =====
  http.get("*/getCustomers", async ({ request }) => {
    await simulateDelay();
    const url = new URL(request.url);
    const ibx = url.searchParams.get("ibx") ?? "";
    return HttpResponse.json(mockCustomers[ibx] ?? []);
  }),

  // ===== GET /getAssetIds?ibx= =====
  http.get("*/getAssetIds", async ({ request }) => {
    await simulateDelay();
    const url = new URL(request.url);
    const ibx = url.searchParams.get("ibx") ?? "";
    return HttpResponse.json({ data: mockAssets[ibx] ?? [] });
  }),

  // ===== POST /getTagIds?ibx= =====
  http.post("*/getTagIds", async ({ request }) => {
    await simulateDelay();
    // Consume body to avoid runtime errors
    await request.json();
    // Return all tags (300 items) — real API would filter by asset overlap
    return HttpResponse.json(mockTags);
  }),

  // ===== GET /gims/getCustomTagRules (paginated, server-side) =====
  http.get("*/gims/getCustomTagRules", async ({ request }) => {
    await simulateDelay();
    const url = new URL(request.url);
    const draw = Number(url.searchParams.get("draw") ?? "1");
    const limit = Number(url.searchParams.get("limit") ?? "10");
    const startRecord = Number(url.searchParams.get("startRecord") ?? "0");
    const sortBy = url.searchParams.get("sortBy") ?? "uploadedOn";
    const sortOrder = url.searchParams.get("sortOrder") ?? "desc";
    const searchTerm = url.searchParams.get("search") ?? "";
    const customerFilter = url.searchParams.get("customerName") ?? "";
    const ibxFilter = url.searchParams.get("ibx") ?? "";

    // Filter by IBX if provided
    let filtered = ibxFilter
      ? mockRules.filter((r) => r.ibx === ibxFilter)
      : [...mockRules];

    // Filter by customer name (exact match from dropdown)
    if (customerFilter) {
      filtered = filtered.filter((r) => r.customerName === customerFilter);
    }

    // Filter by search term (rule: assets + tags)
    if (searchTerm) {
      const q = searchTerm.toLowerCase();
      filtered = filtered.filter(
        (r) =>
          r.assetIds.some((a) => a.toLowerCase().includes(q)) ||
          r.tagIds.some((t) => t.toLowerCase().includes(q))
      );
    }

    // Sort
    filtered.sort((a, b) => {
      const key = sortBy as keyof typeof a;
      const aVal = String(a[key] ?? "");
      const bVal = String(b[key] ?? "");
      const cmp = aVal.localeCompare(bVal);
      return sortOrder === "asc" ? cmp : -cmp;
    });

    // Paginate
    const page = filtered.slice(startRecord, startRecord + limit);

    // Build rule description for each
    const data = page.map((rule) => ({
      ...rule,
      rule: `for assets in (${rule.assetIds.join(", ")}) and tags in (${rule.tagIds.join(", ")})`,
    }));

    return HttpResponse.json({
      draw,
      recordsTotal: mockRules.length,
      recordsFiltered: filtered.length,
      data,
    });
  }),

  // ===== GET /gims/getCustomTagRuleDetail?ruleId= =====
  http.get("*/gims/getCustomTagRuleDetail", async ({ request }) => {
    await simulateDelay();
    const url = new URL(request.url);
    const ruleId = url.searchParams.get("ruleId") ?? "";
    return HttpResponse.json(generateRuleDetails(ruleId));
  }),

  // ===== POST /gims/saveCustomTagRule =====
  http.post("*/gims/saveCustomTagRule", async ({ request }) => {
    await simulateDelay();
    const body = (await request.json()) as {
      ibx: string;
      ucmId: string;
      customerName: string;
      assetIds: string[];
      tagIds: string[];
    };

    const newRule = addRule(body);
    return HttpResponse.json({
      status: "success",
      message: `Rule ${newRule.ruleId} created successfully`,
    });
  }),

  // ===== POST /gims/updateCustomTagRule =====
  http.post("*/gims/updateCustomTagRule", async ({ request }) => {
    await simulateDelay();
    const body = (await request.json()) as {
      ruleId: string;
      assetIds?: string[];
      tagIds?: string[];
    };

    const updated = updateMockRule(body.ruleId, body);
    if (!updated) {
      return HttpResponse.json(
        { status: "error", message: `Rule ${body.ruleId} not found` },
        { status: 404 }
      );
    }
    return HttpResponse.json({
      status: "success",
      message: `Rule ${body.ruleId} updated successfully`,
    });
  }),

  // ===== DELETE /gims/deleteCustomTagRule?ruleId= =====
  http.delete("*/gims/deleteCustomTagRule", async ({ request }) => {
    await simulateDelay();
    const url = new URL(request.url);
    const ruleId = url.searchParams.get("ruleId") ?? "";

    if (deleteMockRule(ruleId)) {
      return HttpResponse.json({
        status: "success",
        message: `Rule ${ruleId} deleted successfully`,
      });
    }
    return HttpResponse.json(
      { status: "error", message: `Rule ${ruleId} not found` },
      { status: 404 }
    );
  }),
];
