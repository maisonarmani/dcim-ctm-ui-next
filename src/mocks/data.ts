import type { IBX, Customer, Asset, Tag, Rule, RuleDetail } from "@/types";

// --- IBX list ---
export const mockIbxList: IBX[] = [
  { id: "DC1", name: "DC1 - Ashburn" },
  { id: "DC2", name: "DC2 - Dallas" },
  { id: "DC3", name: "DC3 - Chicago" },
  { id: "DC4", name: "DC4 - Silicon Valley" },
  { id: "DC5", name: "DC5 - New York" },
  { id: "DC6", name: "DC6 - Los Angeles" },
  { id: "DC7", name: "DC7 - Miami" },
  { id: "DC8", name: "DC8 - Seattle" },
];

// --- Customers per IBX ---
export const mockCustomers: Record<string, Customer[]> = {
  DC1: [
    { id: "UCM-1001", name: "Acme Corporation" },
    { id: "UCM-1002", name: "Globex Industries" },
    { id: "UCM-1003", name: "Initech Solutions" },
    { id: "UCM-1004", name: "Umbrella Corp" },
  ],
  DC2: [
    { id: "UCM-2001", name: "Wayne Enterprises" },
    { id: "UCM-2002", name: "Stark Industries" },
    { id: "UCM-2003", name: "Oscorp" },
  ],
  DC3: [
    { id: "UCM-3001", name: "Cyberdyne Systems" },
    { id: "UCM-3002", name: "Soylent Corp" },
  ],
  DC4: [
    { id: "UCM-4001", name: "Hooli" },
    { id: "UCM-4002", name: "Pied Piper" },
    { id: "UCM-4003", name: "Aviato" },
    { id: "UCM-4004", name: "Raviga Capital" },
  ],
  DC5: [
    { id: "UCM-5001", name: "Dunder Mifflin" },
    { id: "UCM-5002", name: "Sterling Cooper" },
  ],
  DC6: [
    { id: "UCM-6001", name: "Massive Dynamic" },
    { id: "UCM-6002", name: "Tyrell Corporation" },
  ],
  DC7: [
    { id: "UCM-7001", name: "Bluth Company" },
  ],
  DC8: [
    { id: "UCM-8001", name: "Prestige Worldwide" },
    { id: "UCM-8002", name: "Vandelay Industries" },
  ],
};

// --- All customers (deduplicated, for top-level search) ---
export const allCustomers: Customer[] = (() => {
  const seen = new Set<string>();
  const result: Customer[] = [];
  for (const custs of Object.values(mockCustomers)) {
    for (const c of custs) {
      if (!seen.has(c.id)) {
        seen.add(c.id);
        result.push(c);
      }
    }
  }
  return result;
})();

// --- Assets per IBX ---
export const mockAssets: Record<string, Asset[]> = {
  DC1: [
    { id: "AST-1001", name: "Cabinet A1-R01" },
    { id: "AST-1002", name: "Cabinet A1-R02" },
    { id: "AST-1003", name: "Cabinet A2-R01" },
    { id: "AST-1004", name: "Cabinet A2-R02" },
    { id: "AST-1005", name: "Cabinet B1-R01" },
    { id: "AST-1006", name: "Power Feed PF-01" },
    { id: "AST-1007", name: "Power Feed PF-02" },
    { id: "AST-1008", name: "Cross Connect CC-01" },
    ...Array.from({ length: 292 }, (_, i) => ({
      id: `AST-1${String(i + 9).padStart(3, "0")}`,
      name: `Asset ${["Cabinet", "Power Feed", "Cross Connect", "PDU", "Cage", "Patch Panel"][i % 6]} ${String(i + 9).padStart(3, "0")}`,
    })),
  ],
  DC2: [
    { id: "AST-2001", name: "Cabinet C1-R01" },
    { id: "AST-2002", name: "Cabinet C1-R02" },
    { id: "AST-2003", name: "Cabinet C2-R01" },
    { id: "AST-2004", name: "Power Feed PF-03" },
    { id: "AST-2005", name: "Cross Connect CC-02" },
  ],
  DC3: [
    { id: "AST-3001", name: "Cabinet D1-R01" },
    { id: "AST-3002", name: "Cabinet D1-R02" },
    { id: "AST-3003", name: "Power Feed PF-04" },
  ],
  DC4: [
    { id: "AST-4001", name: "Cabinet E1-R01" },
    { id: "AST-4002", name: "Cabinet E1-R02" },
    { id: "AST-4003", name: "Cabinet E2-R01" },
    { id: "AST-4004", name: "Cabinet E2-R02" },
    { id: "AST-4005", name: "Power Feed PF-05" },
    { id: "AST-4006", name: "Power Feed PF-06" },
  ],
  DC5: [
    { id: "AST-5001", name: "Cabinet F1-R01" },
    { id: "AST-5002", name: "Cabinet F1-R02" },
  ],
  DC6: [
    { id: "AST-6001", name: "Cabinet G1-R01" },
    { id: "AST-6002", name: "Cross Connect CC-03" },
  ],
  DC7: [
    { id: "AST-7001", name: "Cabinet H1-R01" },
  ],
  DC8: [
    { id: "AST-8001", name: "Cabinet I1-R01" },
    { id: "AST-8002", name: "Cabinet I1-R02" },
    { id: "AST-8003", name: "Power Feed PF-07" },
  ],
};

// --- Tags (available per asset set, we return all for simplicity) ---
export const mockTags: Tag[] = [
  { id: "TAG-TEMP", name: "Temperature" },
  { id: "TAG-HUMD", name: "Humidity" },
  { id: "TAG-POWR", name: "Power (kW)" },
  { id: "TAG-AMPD", name: "Amperage Draw" },
  { id: "TAG-VOLT", name: "Voltage" },
  { id: "TAG-COOL", name: "Cooling Capacity" },
  { id: "TAG-AIRP", name: "Air Pressure" },
  { id: "TAG-FLOW", name: "Airflow (CFM)" },
  { id: "TAG-DPNT", name: "Dew Point" },
  { id: "TAG-BRKR", name: "Breaker Status" },
  { id: "TAG-UPS1", name: "UPS Load %" },
  { id: "TAG-FREQ", name: "Frequency (Hz)" },
  { id: "TAG-PFAC", name: "Power Factor" },
  { id: "TAG-ENRG", name: "Energy (kWh)" },
  ...Array.from({ length: 286 }, (_, i) => ({
    id: `TAG-X${String(i + 1).padStart(3, "0")}`,
    name: `Sensor ${["Temperature", "Humidity", "Pressure", "Voltage", "Current", "Flow", "Level", "Speed"][i % 8]} ${String(i + 1).padStart(3, "0")}`,
  })),
];

// --- Existing rules ---
let nextRuleId = 100;

export const mockRules: Rule[] = [
  {
    ruleId: "RULE-001",
    ibx: "DC1",
    customerName: "Acme Corporation",
    ucmId: "UCM-1001",
    assetIds: ["AST-1001", "AST-1002"],
    tagIds: ["TAG-TEMP", "TAG-HUMD", "TAG-POWR"],
    uploadedOn: "2026-05-15T14:30:00Z",
  },
  {
    ruleId: "RULE-002",
    ibx: "DC1",
    customerName: "Globex Industries",
    ucmId: "UCM-1002",
    assetIds: ["AST-1003"],
    tagIds: ["TAG-POWR", "TAG-AMPD"],
    uploadedOn: "2026-05-20T09:15:00Z",
  },
  {
    ruleId: "RULE-003",
    ibx: "DC2",
    customerName: "Wayne Enterprises",
    ucmId: "UCM-2001",
    assetIds: ["AST-2001", "AST-2002", "AST-2003"],
    tagIds: ["TAG-TEMP", "TAG-COOL", "TAG-AIRP", "TAG-FLOW"],
    uploadedOn: "2026-04-10T11:00:00Z",
  },
  {
    ruleId: "RULE-004",
    ibx: "DC4",
    customerName: "Hooli",
    ucmId: "UCM-4001",
    assetIds: ["AST-4001", "AST-4002"],
    tagIds: ["TAG-POWR", "TAG-UPS1"],
    uploadedOn: "2026-06-01T16:45:00Z",
  },
  {
    ruleId: "RULE-005",
    ibx: "DC4",
    customerName: "Pied Piper",
    ucmId: "UCM-4002",
    assetIds: ["AST-4003", "AST-4004", "AST-4005"],
    tagIds: [
      "TAG-TEMP", "TAG-HUMD", "TAG-POWR", "TAG-AMPD", "TAG-VOLT",
      ...Array.from({ length: 30 }, (_, i) => `TAG-X${String(i + 51).padStart(3, "0")}`),
    ],
    uploadedOn: "2026-06-03T08:20:00Z",
  },
  {
    ruleId: "RULE-006",
    ibx: "DC1",
    customerName: "Initech Solutions",
    ucmId: "UCM-1003",
    assetIds: ["AST-1005", "AST-1006"],
    tagIds: ["TAG-ENRG", "TAG-PFAC"],
    uploadedOn: "2026-03-22T13:10:00Z",
  },
  {
    ruleId: "RULE-007",
    ibx: "DC2",
    customerName: "Stark Industries",
    ucmId: "UCM-2002",
    assetIds: ["AST-2004", "AST-2005"],
    tagIds: ["TAG-BRKR", "TAG-FREQ"],
    uploadedOn: "2026-05-28T10:30:00Z",
  },
  {
    ruleId: "RULE-008",
    ibx: "DC5",
    customerName: "Dunder Mifflin",
    ucmId: "UCM-5001",
    assetIds: ["AST-5001"],
    tagIds: ["TAG-TEMP"],
    uploadedOn: "2026-02-14T15:00:00Z",
  },
  {
    ruleId: "RULE-009",
    ibx: "DC3",
    customerName: "Cyberdyne Systems",
    ucmId: "UCM-3001",
    assetIds: ["AST-3001", "AST-3002", "AST-3003"],
    tagIds: [
      "TAG-TEMP", "TAG-HUMD", "TAG-POWR", "TAG-COOL", "TAG-UPS1", "TAG-ENRG",
      ...Array.from({ length: 50 }, (_, i) => `TAG-X${String(i + 1).padStart(3, "0")}`),
    ],
    uploadedOn: "2026-06-05T07:00:00Z",
  },
  {
    ruleId: "RULE-010",
    ibx: "DC8",
    customerName: "Vandelay Industries",
    ucmId: "UCM-8002",
    assetIds: ["AST-8001", "AST-8002"],
    tagIds: ["TAG-POWR", "TAG-VOLT", "TAG-AMPD"],
    uploadedOn: "2026-01-30T12:45:00Z",
  },
  {
    ruleId: "RULE-011",
    ibx: "DC6",
    customerName: "Massive Dynamic",
    ucmId: "UCM-6001",
    assetIds: ["AST-6001", "AST-6002"],
    tagIds: ["TAG-TEMP", "TAG-DPNT", "TAG-FLOW"],
    uploadedOn: "2026-04-18T09:00:00Z",
  },
  {
    ruleId: "RULE-012",
    ibx: "DC4",
    customerName: "Aviato",
    ucmId: "UCM-4003",
    assetIds: ["AST-4006"],
    tagIds: ["TAG-POWR"],
    uploadedOn: "2026-05-01T17:30:00Z",
  },
];

// --- Mutable helpers for create/update/delete ---

export function addRule(rule: Omit<Rule, "ruleId" | "uploadedOn">): Rule {
  const newRule: Rule = {
    ...rule,
    ruleId: `RULE-${String(++nextRuleId).padStart(3, "0")}`,
    uploadedOn: new Date().toISOString(),
  };
  mockRules.unshift(newRule);
  return newRule;
}

export function updateMockRule(ruleId: string, data: Partial<Rule>): Rule | null {
  const idx = mockRules.findIndex((r) => r.ruleId === ruleId);
  if (idx === -1) return null;
  mockRules[idx] = { ...mockRules[idx], ...data, uploadedOn: new Date().toISOString() };
  return mockRules[idx];
}

export function deleteMockRule(ruleId: string): boolean {
  const idx = mockRules.findIndex((r) => r.ruleId === ruleId);
  if (idx === -1) return false;
  mockRules.splice(idx, 1);
  return true;
}

// --- Rule detail generator ---

export function generateRuleDetails(ruleId: string): RuleDetail[] {
  const rule = mockRules.find((r) => r.ruleId === ruleId);
  if (!rule) return [];

  const details: RuleDetail[] = [];
  for (const assetId of rule.assetIds) {
    for (const tagId of rule.tagIds) {
      details.push({
        assetId,
        tagId,
        ibx: rule.ibx,
        uploadedOn: rule.uploadedOn,
      });
    }
  }
  return details;
}
