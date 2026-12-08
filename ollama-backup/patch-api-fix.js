const fs = require("fs");
const file = "app/frontend/src/services/api.js";
let s = fs.readFileSync(file, "utf8");

function once(oldText, newText, label) {
  const count = s.split(oldText).length - 1;
  if (count !== 1) throw new Error(`${label}: expected 1 match, found ${count}`);
  s = s.replace(oldText, newText);
  console.log("Patched:", label);
}

if (!s.includes("export async function getOllamaStatus")) {
  once(
`export async function listLlmModels() {
  const res = await fetch("/api/llm/models");
  const data = await readJsonResponse(res, "The local server returned invalid text model data.");
  return (data.models || []).map(normalizeModel);
}`,
`export async function listLlmModels() {
  const res = await fetch("/api/llm/models");
  const data = await readJsonResponse(res, "The local server returned invalid text model data.");
  return (data.models || []).map(normalizeModel);
}

export async function getOllamaStatus() {
  try {
    const res = await fetch("/api/ollama/status");
    return await readJsonResponse(res, "The local server returned invalid Ollama status.");
  } catch (err) {
    return { ok: true, reachable: false, models: [], error: err.message };
  }
}

export async function listOllamaModels() {
  const res = await fetch("/api/ollama/models");
  const data = await readJsonResponse(res, "The local server returned invalid Ollama model data.");
  return data.models || [];
}`,
"Add Ollama API helpers"
  );
} else {
  console.log("Ollama API helpers already exist.");
}

if (!s.includes('const endpoint = options.provider === "ollama"')) {
  once(
`      messages,
      temperature: options.temperature,
      max_tokens: options.maxTokens,
      stream: true,`,
`      messages,
      model: options.model,
      temperature: options.temperature,
      max_tokens: options.maxTokens,
      stream: true,`,
"Pass selected model in streaming request"
  );

  once(
`  const res = await fetch("/api/llm/chat", fetchOpts);`,
`  const endpoint = options.provider === "ollama" ? "/api/ollama/chat" : "/api/llm/chat";
  const res = await fetch(endpoint, fetchOpts);`,
"Route streaming requests by provider"
  );
} else {
  console.log("Provider-aware streaming endpoint already exists.");
}

fs.writeFileSync(file, s, "utf8");
console.log("Ollama API patch complete.");
