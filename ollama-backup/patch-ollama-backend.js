const fs = require("fs");

function replaceOnce(file, before, after, label) {
  const source = fs.readFileSync(file, "utf8");
  const count = source.split(before).length - 1;
  if (count !== 1) {
    throw new Error(`${label}: expected 1 match, found ${count}. No replacement made.`);
  }
  fs.writeFileSync(file, source.replace(before, after), "utf8");
  console.log("Patched:", label);
}

const server = "scripts/server/serve.cjs";
const api = "app/frontend/src/services/api.js";

replaceOnce(
  server,
  "async function doLlmChat(req, res, body, retryCount = 0) {",
  String.raw`
async function doOllamaChat(req, res, body) {
  const model = String(body.model || "").trim();
  if (!model) return json(res, 400, { ok: false, error: "Choose an Ollama model first." });

  const rawMessages = Array.isArray(body.messages) ? body.messages : [];
  if (!rawMessages.length) return json(res, 400, { ok: false, error: "No messages supplied." });

  // First integration pass supports text and document context, not image payloads.
  const messages = [];
  for (const message of rawMessages) {
    let content = message.content;
    if (Array.isArray(content)) {
      if (content.some((item) => item?.type === "image_url")) {
        return json(res, 400, { ok: false, error: "Image attachments are not enabled for Ollama yet. Switch to a vision-enabled GGUF model." });
      }
      content = content.map((item) => item?.text || "").join("\n");
    }
    messages.push({ role: message.role || "user", content: String(content || "") });
  }

  const controller = new AbortController();
  const abortUpstream = () => {
    if (!res.writableEnded) controller.abort();
  };
  res.on("close", abortUpstream);

  try {
    const webAugmentation = await augmentMessagesWithWebSearch(messages, body);
    const options = {
      temperature: Number.isFinite(Number(body.temperature)) ? Number(body.temperature) : 0.7,
      top_p: Number.isFinite(Number(body.top_p)) ? Number(body.top_p) : 0.95,
      top_k: Number.isFinite(Number(body.top_k)) ? Number(body.top_k) : 40,
      repeat_penalty: Number.isFinite(Number(body.repeat_penalty)) ? Number(body.repeat_penalty) : 1.1,
      num_predict: Math.max(1, Math.min(8192, Number(body.max_tokens) || 1024)),
    };
    if (Number.isFinite(Number(body.min_p))) options.min_p = Number(body.min_p);
    if (Number.isInteger(Number(body.seed))) options.seed = Number(body.seed);
    if (Number.isInteger(Number(body.num_ctx)) && Number(body.num_ctx) > 0) {
      options.num_ctx = Math.min(32768, Number(body.num_ctx));
    }

    const upstream = await fetch("http://127.0.0.1:11434/api/chat", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        model,
        messages: webAugmentation.messages,
        stream: true,
        options,
      }),
      signal: controller.signal,
    });

    if (!upstream.ok) {
      const errorText = await upstream.text();
      let message = errorText || `Ollama returned HTTP ${upstream.status}`;
      try { message = JSON.parse(errorText).error || message; } catch (_) {}
      return json(res, upstream.status, { ok: false, error: message });
    }

    res.writeHead(200, {
      "Content-Type": "text/event-stream; charset=utf-8",
      "Cache-Control": "no-cache, no-transform",
      "Connection": "keep-alive",
      "X-Accel-Buffering": "no",
      "X-Content-Type-Options": "nosniff",
    });
    res.flushHeaders?.();

    if (webAugmentation.webSources?.length) {
      res.write("event: web_sources\ndata: " +
        JSON.stringify({ sources: webAugmentation.webSources }) + "\n\n");
    }

    let buffer = "";
    let usage = null;
    for await (const chunk of upstream.body) {
      buffer += Buffer.from(chunk).toString("utf8");
      const lines = buffer.split(/\r?\n/);
      buffer = lines.pop() || "";

      for (const line of lines) {
        if (!line.trim()) continue;
        let item;
        try { item = JSON.parse(line); } catch (_) { continue; }

        const token = item.message?.content || "";
        if (token) {
          res.write("data: " + JSON.stringify({
            choices: [{ delta: { content: token } }]
          }) + "\n\n");
        }

        if (item.done) {
          usage = {
            prompt_tokens: item.prompt_eval_count || 0,
            completion_tokens: item.eval_count || 0,
            total_tokens: (item.prompt_eval_count || 0) + (item.eval_count || 0),
          };
          res.write("data: " + JSON.stringify({
            choices: [{ finish_reason: "stop", delta: {} }],
            usage,
          }) + "\n\n");
        }
      }
    }

    if (buffer.trim()) {
      try {
        const item = JSON.parse(buffer);
        if (item.message?.content) {
          res.write("data: " + JSON.stringify({
            choices: [{ delta: { content: item.message.content } }]
          }) + "\n\n");
        }
      } catch (_) {}
    }

    if (!res.writableEnded) {
      res.write("data: [DONE]\n\n");
      res.end();
    }
  } catch (err) {
    if (err.name === "AbortError") return;
    console.error("[ollama] Chat error:", err);
    if (!res.headersSent) {
      json(res, 502, { ok: false, error: err.message || "Could not connect to Ollama." });
    } else if (!res.writableEnded) {
      res.write("data: " + JSON.stringify({ error: err.message || "Ollama chat failed." }) + "\n\n");
      res.end();
    }
  } finally {
    res.removeListener("close", abortUpstream);
  }
}

async function doLlmChat(req, res, body, retryCount = 0) {`,
  "Ollama chat handler"
);

replaceOnce(
  server,
  '  if (req.url === "/api/llm/chat" && req.method === "POST") {',
  String.raw`  if ((req.url === "/api/ollama/status" || req.url === "/api/ollama/models") && req.method === "GET") {
    try {
      const response = await fetch("http://127.0.0.1:11434/api/tags");
      if (!response.ok) throw new Error("Ollama returned HTTP " + response.status);
      const data = await response.json();
      const models = (data.models || []).map((model) => ({
        name: model.name,
        size: model.size || 0,
        modified_at: model.modified_at || "",
        details: model.details || {},
      }));
      return json(res, 200, {
        ok: true,
        reachable: true,
        models,
      });
    } catch (err) {
      return json(res, 200, {
        ok: true,
        reachable: false,
        models: [],
        error: err.message || "Ollama is not running.",
      });
    }
  }

  if (req.url === "/api/ollama/chat" && req.method === "POST") {
    const body = await readJsonBody(req, res);
    if (!body) return;
    await doOllamaChat(req, res, body);
    return;
  }

  if (req.url === "/api/llm/chat" && req.method === "POST") {`,
  "Ollama server routes"
);

replaceOnce(
  api,
  'export async function listLlmModels() {\n  const res = await fetch("/api/llm/models");\n  const data = await readJsonResponse(res, "The local server returned invalid text model data.");\n  return (data.models || []).map(normalizeModel);\n}\n',
  String.raw`export async function listLlmModels() {
  const res = await fetch("/api/llm/models");
  const data = await readJsonResponse(res, "The local server returned invalid text model data.");
  return (data.models || []).map(normalizeModel);
}

export async function getOllamaStatus() {
  try {
    const res = await fetch("/api/ollama/status");
    return await readJsonResponse(res, "The local server returned invalid Ollama status.");
  } catch (err) {
    return { reachable: false, models: [], error: err.message };
  }
}

export async function listOllamaModels() {
  const data = await getOllamaStatus();
  return data.models || [];
}
`,
  "Ollama API helpers"
);

replaceOnce(
  api,
  '      messages,\n      temperature: options.temperature,',
  '      messages,\n      model: options.model,\n      temperature: options.temperature,',
  "Chat request model field"
);

replaceOnce(
  api,
  '  const res = await fetch("/api/llm/chat", fetchOpts);',
  '  const endpoint = options.provider === "ollama" ? "/api/ollama/chat" : "/api/llm/chat";\n  const res = await fetch(endpoint, fetchOpts);',
  "Provider-aware chat endpoint"
);

console.log("\nOllama server/API patch completed.");
