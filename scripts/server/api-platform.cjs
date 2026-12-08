// api-platform.cjs — FreeLLMAPI-inspired Universal API Management Platform backend for Pupil Agent
const fs = require("fs");
const path = require("path");

const CONFIG_DIR = path.join(__dirname, "..", "..", "app", "config");
const PROVIDERS_PATH = path.join(CONFIG_DIR, "api-platform-providers.json");
const LOGS_PATH = path.join(CONFIG_DIR, "api-platform-logs.json");
const ROUTING_CONFIG_PATH = path.join(CONFIG_DIR, "api-platform-routing.json");

if (!fs.existsSync(CONFIG_DIR)) {
  fs.mkdirSync(CONFIG_DIR, { recursive: true });
}

const DEFAULT_API_PROVIDERS = [
  {
    id: "freellmapi",
    name: "FreeLLMAPI (Unified)",
    baseUrl: "https://api.freellmapi.com/v1",
    apiKey: "",
    format: "openai",
    enabled: true,
    priority: 1,
    monthlyBudgetTokens: 1500000000,
    usedTokens: 656800000,
    routingStrategy: "auto",
    isBuiltin: true,
  },
  {
    id: "openai",
    name: "OpenAI",
    baseUrl: "https://api.openai.com/v1",
    apiKey: "",
    format: "openai",
    enabled: true,
    priority: 2,
    monthlyBudgetTokens: 500000000,
    usedTokens: 120000000,
    routingStrategy: "manual",
    isBuiltin: true,
  },
  {
    id: "anthropic",
    name: "Anthropic",
    baseUrl: "https://api.anthropic.com/v1",
    apiKey: "",
    format: "anthropic",
    enabled: true,
    priority: 3,
    monthlyBudgetTokens: 500000000,
    usedTokens: 95000000,
    routingStrategy: "manual",
    isBuiltin: true,
  },
  {
    id: "gemini",
    name: "Google Gemini",
    baseUrl: "https://generativelanguage.googleapis.com/v1beta/openai",
    apiKey: "",
    format: "openai",
    enabled: true,
    priority: 4,
    monthlyBudgetTokens: 1000000000,
    usedTokens: 240000000,
    routingStrategy: "manual",
    isBuiltin: true,
  },
  {
    id: "openrouter",
    name: "OpenRouter",
    baseUrl: "https://openrouter.ai/api/v1",
    apiKey: "",
    format: "openai",
    enabled: true,
    priority: 5,
    monthlyBudgetTokens: 1000000000,
    usedTokens: 310000000,
    routingStrategy: "auto",
    isBuiltin: true,
  },
  {
    id: "groq",
    name: "Groq",
    baseUrl: "https://api.groq.com/openai/v1",
    apiKey: "",
    format: "openai",
    enabled: true,
    priority: 6,
    monthlyBudgetTokens: 500000000,
    usedTokens: 180000000,
    routingStrategy: "manual",
    isBuiltin: true,
  },
  {
    id: "deepseek",
    name: "DeepSeek",
    baseUrl: "https://api.deepseek.com/v1",
    apiKey: "",
    format: "openai",
    enabled: true,
    priority: 7,
    monthlyBudgetTokens: 500000000,
    usedTokens: 210000000,
    routingStrategy: "manual",
    isBuiltin: true,
  },
  {
    id: "mistral",
    name: "Mistral AI",
    baseUrl: "https://api.mistral.ai/v1",
    apiKey: "",
    format: "openai",
    enabled: true,
    priority: 8,
    monthlyBudgetTokens: 300000000,
    usedTokens: 45000000,
    routingStrategy: "manual",
    isBuiltin: true,
  },
  {
    id: "together",
    name: "Together AI",
    baseUrl: "https://api.together.xyz/v1",
    apiKey: "",
    format: "openai",
    enabled: false,
    priority: 9,
    monthlyBudgetTokens: 300000000,
    usedTokens: 0,
    routingStrategy: "manual",
    isBuiltin: true,
  },
  {
    id: "cerebras",
    name: "Cerebras",
    baseUrl: "https://api.cerebras.ai/v1",
    apiKey: "",
    format: "openai",
    enabled: false,
    priority: 10,
    monthlyBudgetTokens: 300000000,
    usedTokens: 0,
    routingStrategy: "manual",
    isBuiltin: true,
  },
  {
    id: "ollama",
    name: "Ollama (Local)",
    baseUrl: "http://127.0.0.1:11434/v1",
    apiKey: "ollama",
    format: "openai",
    enabled: true,
    priority: 11,
    monthlyBudgetTokens: 10000000000,
    usedTokens: 15000000,
    routingStrategy: "manual",
    isBuiltin: true,
  }
];

function getProvidersState() {
  try {
    if (fs.existsSync(PROVIDERS_PATH)) {
      const data = JSON.parse(fs.readFileSync(PROVIDERS_PATH, "utf8"));
      if (Array.isArray(data.providers) && data.providers.length > 0) {
        // Ensure all built-ins are present
        const map = new Map(data.providers.map(p => [p.id, p]));
        for (const bp of DEFAULT_API_PROVIDERS) {
          if (!map.has(bp.id)) {
            map.set(bp.id, bp);
          } else {
            // Merge defaults if missing fields
            const existing = map.get(bp.id);
            map.set(bp.id, { ...bp, ...existing, name: existing.name || bp.name });
          }
        }
        return { providers: Array.from(map.values()) };
      }
    }
  } catch (err) {
    console.error("  [api-platform] Error reading providers:", err);
  }
  const initial = { providers: DEFAULT_API_PROVIDERS };
  saveProvidersState(initial);
  return initial;
}

function saveProvidersState(state) {
  try {
    fs.writeFileSync(PROVIDERS_PATH, JSON.stringify(state, null, 2), "utf8");
  } catch (err) {
    console.error("  [api-platform] Error saving providers:", err);
  }
}

function getLogsState() {
  try {
    if (fs.existsSync(LOGS_PATH)) {
      const data = JSON.parse(fs.readFileSync(LOGS_PATH, "utf8"));
      if (Array.isArray(data.logs)) return data;
    }
  } catch (_) {}
  return { logs: [] };
}

function saveLogsState(state) {
  try {
    // Keep last 500 logs
    if (state.logs && state.logs.length > 500) {
      state.logs = state.logs.slice(0, 500);
    }
    fs.writeFileSync(LOGS_PATH, JSON.stringify(state, null, 2), "utf8");
  } catch (err) {
    console.error("  [api-platform] Error saving logs:", err);
  }
}

function getRoutingConfig() {
  const defaultRouting = {
    strategy: "auto", // auto, auto:fast, auto:smart, fusion, manual
    fallbackEnabled: true,
    maxRetries: 3,
    timeoutMs: 60000,
    preferredProviderId: "freellmapi",
  };
  try {
    if (fs.existsSync(ROUTING_CONFIG_PATH)) {
      const data = JSON.parse(fs.readFileSync(ROUTING_CONFIG_PATH, "utf8"));
      return { ...defaultRouting, ...data };
    }
  } catch (_) {}
  saveRoutingConfig(defaultRouting);
  return defaultRouting;
}

function saveRoutingConfig(config) {
  try {
    fs.writeFileSync(ROUTING_CONFIG_PATH, JSON.stringify(config, null, 2), "utf8");
  } catch (err) {
    console.error("  [api-platform] Error saving routing config:", err);
  }
}

function logApiRequest(entry) {
  const state = getLogsState();
  const newEntry = {
    id: "req_" + Date.now() + "_" + Math.random().toString(36).slice(2, 7),
    timestamp: new Date().toISOString(),
    provider: entry.provider || "unknown",
    model: entry.model || "auto",
    status: entry.status || "success", // success, failed, rate_limited
    statusCode: Number(entry.statusCode) || 200,
    inputTokens: Number(entry.inputTokens) || 0,
    outputTokens: Number(entry.outputTokens) || 0,
    totalTokens: (Number(entry.inputTokens) || 0) + (Number(entry.outputTokens) || 0),
    latencyMs: Number(entry.latencyMs) || 0,
    error: entry.error || null,
  };
  state.logs.unshift(newEntry);
  saveLogsState(state);

  // Update provider token usage
  if (entry.providerId && newEntry.totalTokens > 0) {
    const pState = getProvidersState();
    const prov = pState.providers.find(p => p.id === entry.providerId);
    if (prov) {
      prov.usedTokens = (Number(prov.usedTokens) || 0) + newEntry.totalTokens;
      saveProvidersState(pState);
    }
  }
}

function getDashboardStats() {
  const pState = getProvidersState();
  const lState = getLogsState();
  const providers = pState.providers || [];
  const logs = lState.logs || [];

  const activeProvidersCount = providers.filter(p => p.enabled && p.apiKey).length;
  const totalRequests = logs.length;
  const successfulRequests = logs.filter(l => l.status === "success").length;
  const failedRequests = totalRequests - successfulRequests;

  let totalTokensConsumed = 0;
  let totalRemainingQuota = 0;
  let totalMonthlyAllocation = 0;

  for (const p of providers) {
    const allocated = Number(p.monthlyBudgetTokens) || 1000000000;
    const used = Number(p.usedTokens) || 0;
    totalMonthlyAllocation += allocated;
    totalTokensConsumed += used;
    totalRemainingQuota += Math.max(0, allocated - used);
  }

  // Provider health calculation
  const providerHealth = providers.map(p => {
    const pLogs = logs.filter(l => l.provider === p.id || l.providerId === p.id);
    const pSuccess = pLogs.filter(l => l.status === "success").length;
    const healthScore = pLogs.length > 0 ? Math.round((pSuccess / pLogs.length) * 100) : (p.enabled ? 100 : 0);
    return {
      id: p.id,
      name: p.name,
      enabled: p.enabled,
      hasKey: Boolean(p.apiKey),
      healthScore,
      requestsCount: pLogs.length,
    };
  });

  const routing = getRoutingConfig();

  return {
    ok: true,
    totalApiRequests: totalRequests,
    totalTokensConsumed,
    remainingTokenQuota: totalRemainingQuota,
    monthlyTokenAllocation: totalMonthlyAllocation,
    activeProviders: activeProvidersCount,
    totalProviders: providers.length,
    successfulRequests,
    failedRequests,
    successRate: totalRequests > 0 ? Math.round((successfulRequests / totalRequests) * 100) : 100,
    providerHealth,
    currentRoutingStatus: routing,
  };
}

module.exports = {
  getProvidersState,
  saveProvidersState,
  getLogsState,
  logApiRequest,
  getDashboardStats,
  getRoutingConfig,
  saveRoutingConfig,
  DEFAULT_API_PROVIDERS,
};
