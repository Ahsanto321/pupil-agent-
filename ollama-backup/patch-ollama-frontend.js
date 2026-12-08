const fs = require("fs");

const file = "app/frontend/src/components/TextChat.jsx";
let s = fs.readFileSync(file, "utf8");

function once(oldText, newText, label) {
  const count = s.split(oldText).length - 1;
  if (count !== 1) throw new Error(`${label}: expected 1 match, found ${count}`);
  s = s.replace(oldText, newText);
  console.log("Patched:", label);
}

// Replace one occurrence at a time when JSX props are repeated.
function first(oldText, newText, label) {
  const index = s.indexOf(oldText);
  if (index === -1) throw new Error(`${label}: no remaining match`);
  s = s.slice(0, index) + newText + s.slice(index + oldText.length);
  console.log("Patched:", label);
}
// Confirm the backend API helpers exist before editing the UI.
const api = fs.readFileSync("app/frontend/src/services/api.js", "utf8");
for (const name of ["getOllamaStatus", "listOllamaModels"]) {
  if (!api.includes(`function ${name}`) && !api.includes(`function ${name}(`) &&
      !api.includes(`const ${name}`) && !api.includes(`export async function ${name}`)) {
    throw new Error(`Missing API helper ${name} in services/api.js`);
  }
}

once(
`  getLlmStatus,
  listLlmModels,`,
`  getLlmStatus,
  listLlmModels,
  getOllamaStatus,
  listOllamaModels,`,
"Import Ollama API helpers"
);

once(
`  const [selectedModel, setSelectedModel] = useState("");
  const [messages, setMessages] = useState([]);`,
`  const [selectedModel, setSelectedModel] = useState("");
  const [provider, setProvider] = useState(() => localStorage.getItem("chatProvider") === "ollama" ? "ollama" : "gguf");
  const [ollamaModels, setOllamaModels] = useState([]);
  const [ollamaStatus, setOllamaStatus] = useState({ reachable: false, models: [] });
  const [selectedOllamaModel, setSelectedOllamaModel] = useState(() => localStorage.getItem("selectedOllamaModel") || "");
  const [messages, setMessages] = useState([]);`,
"Add Ollama provider state"
);

once(
`  const supportsVision = Boolean(status.ready && status.settings?.supportsVision);`,
`  const chatReady = provider === "ollama"
    ? Boolean(ollamaStatus.reachable && selectedOllamaModel && ollamaModels.some((model) => model.name === selectedOllamaModel))
    : status.ready;
  const supportsVision = Boolean(provider === "gguf" && status.ready && status.settings?.supportsVision);`,
"Add provider-aware chat readiness"
);

once(
`  const refresh = useCallback(async () => {
    const [nextModels, nextStatus] = await Promise.all([listLlmModels(), getLlmStatus()]);
    const selectableModels = nextModels.filter((model) => !model.isProjector);
    setModels(selectableModels);
    setStatus(nextStatus);
    const active = nextStatus.settings?.model;
    setSelectedModel((current) => {
      const saved = localStorage.getItem("selectedLlmModel");
      const savedExists = selectableModels.some((m) => m.filename === saved);
      return active || current || (savedExists ? saved : "") || selectableModels[0]?.filename || "";
    });
  }, []);`,
`  const refresh = useCallback(async () => {
    const [nextModels, nextStatus, nextOllamaStatus, nextOllamaModels] = await Promise.all([
      listLlmModels(),
      getLlmStatus(),
      getOllamaStatus().catch(() => ({ reachable: false, models: [] })),
      listOllamaModels().catch(() => []),
    ]);
    const selectableModels = nextModels.filter((model) => !model.isProjector);
    setModels(selectableModels);
    setStatus(nextStatus);
    setOllamaStatus(nextOllamaStatus);
    setOllamaModels(nextOllamaModels);
    const active = nextStatus.settings?.model;
    setSelectedModel((current) => {
      const saved = localStorage.getItem("selectedLlmModel");
      const savedExists = selectableModels.some((m) => m.filename === saved);
      return active || current || (savedExists ? saved : "") || selectableModels[0]?.filename || "";
    });
    setSelectedOllamaModel((current) => {
      const saved = localStorage.getItem("selectedOllamaModel");
      const savedExists = nextOllamaModels.some((m) => m.name === saved);
      return (savedExists ? saved : "") || (nextOllamaModels.some((m) => m.name === current) ? current : "") || nextOllamaModels[0]?.name || "";
    });
  }, []);`,
"Discover Ollama models during refresh"
);

once(
`      }).catch(() => {});
      getDownloadProgress().then((state) => {`,
`      }).catch(() => {});
      getOllamaStatus().then((nextStatus) => setOllamaStatus(nextStatus)).catch(() => {});
      listOllamaModels().then((nextModels) => {
        setOllamaModels(nextModels);
        setSelectedOllamaModel((current) => {
          const saved = localStorage.getItem("selectedOllamaModel");
          return nextModels.some((m) => m.name === saved) ? saved
            : (nextModels.some((m) => m.name === current) ? current : (nextModels[0]?.name || ""));
        });
      }).catch(() => {});
      getDownloadProgress().then((state) => {`,
"Poll Ollama status and model list"
);

once(
`        if (conv.model && models.some(m => m.filename === conv.model)) {
          setSelectedModel(conv.model);
        }`,
`        if (conv.model && models.some(m => m.filename === conv.model)) {
          setProvider("gguf");
          localStorage.setItem("chatProvider", "gguf");
          setSelectedModel(conv.model);
        } else if (conv.model && ollamaModels.some(m => m.name === conv.model)) {
          setProvider("ollama");
          localStorage.setItem("chatProvider", "ollama");
          setSelectedOllamaModel(conv.model);
        }`,
"Restore provider from conversation model"
);

once(
`  const handleCancelLlmLoad = async () => {`,
`  const handleOllamaModelChange = (name) => {
    if (!name) return;
    setProvider("ollama");
    localStorage.setItem("chatProvider", "ollama");
    setSelectedOllamaModel(name);
    localStorage.setItem("selectedOllamaModel", name);
    setMessages([]);
    setTokenUsage({ prompt_tokens: 0, completion_tokens: 0, total_tokens: 0 });
  };

  const handleCancelLlmLoad = async () => {`,
"Add Ollama model selection handler"
);

once(
`    if ((!text && !hasAttachments) || isBusy || !status.ready) return;`,
`    if ((!text && !hasAttachments) || isBusy || !chatReady) return;
    if (provider === "ollama" && attachments.some((attachment) => attachment.type === "image")) {
      showAlert({
        title: "Images aren't enabled for Ollama yet",
        message: "Switch to a vision-enabled GGUF model to send image attachments.",
      });
      return;
    }`,
"Make send guard provider-aware"
);

once(
`      const thinkingEnabled = deepThinkEnabled;`,
`      const thinkingEnabled = provider === "gguf" && deepThinkEnabled;`,
"Keep DeepThink GGUF-only"
);

once(
`      const response = await streamChatWithLlm(requestMessages, {
        temperature: textSettings?.temperature || 0.7,`,
`      const response = await streamChatWithLlm(requestMessages, {
        provider,
        model: provider === "ollama" ? selectedOllamaModel : undefined,
        temperature: textSettings?.temperature || 0.7,`,
"Pass Ollama provider and model to chat API"
);

once(
`  const hasMessages = messages.length > 0;
  // Shows what is actually loaded, not just what was last chosen
  const modelLabel = status.ready && status.settings?.model
    ? status.settings.model.replace(/\\.gguf$/i, "")
    : "Select model";`,
`  const hasMessages = messages.length > 0;
  const selectedChatModel = provider === "ollama" ? selectedOllamaModel : selectedModel;
  const modelLabel = provider === "ollama"
    ? (selectedOllamaModel || "Select Ollama model")
    : (status.ready && status.settings?.model ? status.settings.model.replace(/\\.gguf$/i, "") : "Select model");`,
"Show active provider model label"
);

once(
`  const composerPlaceholder = status.ready ? "Ask anything" : "Select a model to start chatting";`,
`  const composerPlaceholder = chatReady ? "Ask anything" : (provider === "ollama" ? "Choose an Ollama model to start chatting" : "Select a model to start chatting");`,
"Update composer placeholder"
);

once(
`    ...(status.ready ? [`,
`    ...(chatReady ? [`,
"Enable home suggestions for either provider"
);

for (const [oldText, newText, label] of [
  [`disabled={!status.ready || isBusy}`, `disabled={!chatReady || isBusy}`, "Composer input readiness"],
  [`disabled={!status.ready || isBusy}`, `disabled={!chatReady || isBusy}`, "Attachment button readiness"],
  [`title={status.ready ? "Attach files (text/code) or images (vision models only)" : "Load a model to attach files"}`, `title={chatReady ? (provider === "ollama" ? "Attach text/code files" : "Attach files (text/code) or images (vision models only)") : "Load or select a model to attach files"}`, "Attachment tooltip"],
  [`disabled={!status.ready || isBusy}`, `disabled={!chatReady || isBusy}`, "Web button readiness"],
  [`title={status.ready ? status.settings?.model : "Choose a text model to load"}`, `title={modelLabel}`, "Model picker tooltip"],
  [`{status.ready && <span className="chat-model-dot" aria-hidden="true" />}`, `{chatReady && <span className="chat-model-dot" aria-hidden="true" />}`, "Model picker active dot"],
  [`{isBusy && status.ready ? (`, `{isBusy && chatReady ? (`, "Stop button readiness"],
  [`disabled={(!input.trim() && attachments.length === 0) || !status.ready}`, `disabled={(!input.trim() && attachments.length === 0) || !chatReady}`, "Send button readiness"]
]) first(oldText, newText, label);

// Switch provider and render Ollama models in the existing model menu.
once(
`                  <div className="chat-model-menu-label">Text models</div>
                  {models.length === 0 && (`,
`                  <div className="chat-model-menu-label">Text models</div>
                  <div className="chat-model-menu-label" style={{ display: "flex", gap: 8 }}>
                    <button type="button" className="chat-model-menu-item" onClick={() => { setProvider("gguf"); localStorage.setItem("chatProvider", "gguf"); }}>GGUF</button>
                    <button type="button" className="chat-model-menu-item" onClick={() => { setProvider("ollama"); localStorage.setItem("chatProvider", "ollama"); }}>Ollama</button>
                  </div>
                  {provider === "ollama" && (
                    <>
                      <div className="chat-model-menu-label">Installed Ollama models</div>
                      {!ollamaStatus.reachable && <div className="chat-model-menu-item">Ollama isn't reachable. Start Ollama and refresh.</div>}
                      {ollamaStatus.reachable && ollamaModels.length === 0 && <div className="chat-model-menu-item">No Ollama models found.</div>}
                      {ollamaModels.map((m) => {
                        const isActive = m.name === selectedOllamaModel;
                        return (
                          <button
                            type="button"
                            role="menuitem"
                            key={m.name}
                            className={\`chat-model-menu-item \${isActive ? "selected" : ""}\`}
                            onClick={() => handleOllamaModelChange(m.name)}
                            title={m.name}
                          >
                            <span className="chat-model-menu-name">{m.name}</span>
                            {isActive && <span className="chat-model-menu-badge">Selected</span>}
                          </button>
                        );
                      })}
                    </>
                  )}
                  {provider === "gguf" && models.length === 0 && (`,
"Add provider switch and Ollama model list"
);

once(
`                  {models.map((m) => {`,
`                  {provider === "gguf" && models.map((m) => {`,
"Show GGUF list only for GGUF provider"
);

once(
`                  {status.ready && (
                    <>
                      <div className="chat-model-menu-divider" />`,
`                  {provider === "gguf" && status.ready && (
                    <>
                      <div className="chat-model-menu-divider" />`,
"Keep GGUF unload action provider-specific"
);

// Persist the provider's actual model name with conversations.
s = s.replace(/saveConversationState\\(([^\\n]*?),\\s*selectedModel(,|\\))/g, "saveConversationState($1, selectedChatModel$2");
console.log("Patched: Conversation model persistence");

// Ensure provider readiness is used in the composer, while GGUF-only controls remain GGUF-only.
fs.writeFileSync(file, s, "utf8");
console.log("Frontend Ollama integration patch applied.");


