// src/App.jsx
import React, { useEffect, useState } from "react";
import { createPortal } from "react-dom";

const API = import.meta.env.VITE_API_BASE || "http://localhost:3000";

/**
 * Modal (portal) - caixa central arredondada tipo cookie-consent
 */
function Modal({ open, onClose, children }) {
  useEffect(() => {
    function onKey(e) {
      if (e.key === "Escape") onClose?.();
    }
    if (open) {
      document.body.style.overflow = "hidden";
      window.addEventListener("keydown", onKey);
    }
    return () => {
      document.body.style.overflow = "";
      window.removeEventListener("keydown", onKey);
    };
  }, [open, onClose]);

  if (!open) return null;

  return createPortal(
    <div className="fixed inset-0 z-[9999] flex items-center justify-center p-6">
      {/* backdrop escuro com blur */}
      <div
        className="absolute inset-0 bg-black/50 backdrop-blur-sm"
        onClick={onClose}
      />
      {/* caixa branca arredondada, central */}
      <div className="relative z-10 w-full max-w-lg bg-white rounded-2xl shadow-2xl p-6">
        {children}
      </div>
    </div>,
    document.body
  );
}

/** normalize numeros field */
function normalizeNumbersField(raw) {
  if (!raw && raw !== 0) return [];
  if (Array.isArray(raw)) {
    return raw.map((x) => Number(String(x))).filter((n) => !Number.isNaN(n));
  }
  if (typeof raw === "string") {
    const onlyDigits = raw.replace(/[^\d,;\s]/g, "");
    const clean = onlyDigits.replace(/\s+/g, "");
    if (clean.length >= 30 && clean.length % 2 === 0) {
      const arr = [];
      for (let i = 0; i < clean.length; i += 2) arr.push(Number(clean.substr(i, 2)));
      return arr.filter((n) => !Number.isNaN(n));
    }
    const tokens = raw.split(/[\s,;]+/).filter(Boolean);
    const parsed = tokens.map((t) => Number(t)).filter((n) => !Number.isNaN(n));
    if (parsed.length) return parsed;
    const fallback = (raw.match(/\d{1,2}/g) || []).map(Number).filter((n) => !Number.isNaN(n));
    return fallback;
  }
  return [];
}

/** LoginScreen */
function LoginScreen({ onLogin }) {
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function tryLogin(e) {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      const res = await fetch(`${API}/auth/login`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ password }),
      });
      const text = await res.text();
      let data = null;
      try { data = text ? JSON.parse(text) : null; } catch {}
      if (!res.ok) {
        const msg = (data && (data.message || data.error)) || text || res.statusText;
        throw new Error(msg);
      }
      if (data && (data.token || data.success)) {
        if (data.token) localStorage.setItem("lg_token", data.token);
        localStorage.setItem("lg_logged_in", "true");
        onLogin();
      } else {
        throw new Error("Resposta de login inválida.");
      }
    } catch (err) {
      setError(err?.message || "Falha na autenticação");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-b from-slate-50 to-white p-6">
      <div className="w-full max-w-md bg-white rounded-2xl shadow-lg p-6 border border-slate-100">
        <h1 className="text-2xl font-semibold text-sky-700 mb-2">Loto Guess</h1>
        <p className="text-sm text-slate-500 mb-4">Digite a senha para acessar o painel.</p>
        <form onSubmit={tryLogin}>
          <label className="block text-xs text-slate-600 mb-1">Senha</label>
          <input
            type="password"
            placeholder="Senha"
            value={password}
            onChange={(e) => { setPassword(e.target.value); setError(""); }}
            className="w-full px-4 py-3 rounded-lg border border-slate-200 mb-3 focus:outline-none focus:ring-2 focus:ring-sky-200"
            autoFocus
          />
          {error && <div className="text-red-600 text-sm mb-3">{error}</div>}
          <button
            type="submit"
            disabled={loading}
            className="w-full bg-sky-600 text-white py-3 rounded-lg font-semibold hover:bg-sky-700 disabled:opacity-60"
          >
            {loading ? "Autenticando..." : "Entrar"}
          </button>
        </form>
      </div>
    </div>
  );
}

/** Recommendation Card */
function RecommendationCard({ rec }) {
  const nums = normalizeNumbersField(rec.numeros);
  return (
    <div className="bg-white border border-slate-100 rounded-xl p-4 shadow-sm">
      <div className="flex justify-between items-start">
        <div>
          <div className="text-xs text-slate-400">Gerado em {rec.created_at ? new Date(rec.created_at).toLocaleString() : "-"}</div>
          <div className="flex flex-wrap gap-2 mt-3">
            {nums.map((n, i) => (
              <span key={`${n}-${i}`} className="inline-flex items-center justify-center px-3 py-1 rounded-full bg-sky-50 text-sky-700 font-medium text-sm">
                {String(n).padStart(2, "0")}
              </span>
            ))}
          </div>
        </div>
        <div className="text-xs text-slate-400 text-right">{rec.source || "ia"}</div>
      </div>
      {rec.justificativa && <div className="mt-3 text-sm text-slate-600">{rec.justificativa}</div>}
    </div>
  );
}

/** App principal */
export default function App() {
  const [logged, setLogged] = useState(Boolean(localStorage.getItem("lg_logged_in")));
  const [recommendations, setRecommendations] = useState([]);
  const [loading, setLoading] = useState(false);
  const [generating, setGenerating] = useState(false);
  const [generated, setGenerated] = useState(null);
  const [showSaveConfirm, setShowSaveConfirm] = useState(false);
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState(null);

  useEffect(() => {
    if (logged) fetchRecommendations();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [logged]);

  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(null), 3500);
    return () => clearTimeout(t);
  }, [toast]);

  async function fetchRecommendations() {
    setLoading(true);
    try {
      const token = localStorage.getItem("lg_token");
      const headers = token ? { Authorization: `Bearer ${token}` } : {};
      const res = await fetch(`${API}/recommendations`, { headers });
      if (!res.ok) throw new Error("Erro ao buscar recomendações");
      const data = await res.json();
      setRecommendations(Array.isArray(data) ? data : (data.data || []));
    } catch (err) {
      console.error(err);
      setToast({ type: "error", text: "Falha ao carregar recomendações" });
    } finally {
      setLoading(false);
    }
  }

  async function handleGenerate() {
    setGenerating(true);
    setGenerated(null);
    setShowSaveConfirm(false);
    try {
      const token = localStorage.getItem("lg_token");
      const headers = token ? { Authorization: `Bearer ${token}`, "Content-Type": "application/json" } : { "Content-Type": "application/json" };

      const possiblePaths = [
        `${API}/contests/generate-ia`,
        `${API}/api/generate`,
        `${API}/generate`,
        `${API}/recommendations/generate`,
        `${API}/generate-ia`
      ];

      let res = null;
      let text = null;
      let json = null;

      for (const url of possiblePaths) {
        try {
          res = await fetch(url, { method: "POST", headers });
          text = await res.text();
          try { json = text ? JSON.parse(text) : null; } catch { json = null; }
          if (res.ok) break;
        } catch (e) {
          res = null;
          json = null;
          text = null;
        }
      }

      if (!res) throw new Error("Falha ao contactar o serviço de geração.");

      let payload = null;
      if (json && json.numeros) payload = json;
      else if (json && json.recommendation) payload = json.recommendation;
      else {
        const m = text && text.match(/"recommendation"\s*:\s*({[\s\S]*})/);
        if (m && m[1]) {
          try { payload = JSON.parse(m[1]); } catch {}
        }
      }

      if (!payload || !payload.numeros) {
        if (json && typeof json.recommendation === "string") {
          try {
            const inner = JSON.parse(json.recommendation);
            if (inner && inner.numeros) payload = inner;
          } catch {}
        }
      }

      if (!payload || !payload.numeros) {
        throw new Error("Resposta inválida da IA (esperado { numeros, justificativa }).");
      }

      payload.numeros = normalizeNumbersField(payload.numeros);
      setGenerated(payload);
      setShowSaveConfirm(true);
      setToast({ type: "success", text: "Recomendação gerada — revise no modal" });
    } catch (err) {
      console.error("Erro gerar:", err);
      setToast({ type: "error", text: err?.message || "Erro ao gerar recomendação" });
    } finally {
      setGenerating(false);
    }
  }

  async function handleSaveGenerated() {
    if (!generated || !Array.isArray(generated.numeros)) {
      setToast({ type: "error", text: "Nenhuma recomendação para salvar." });
      return;
    }

    const nums = generated.numeros.map((n) => Number(n));
    const uniques = Array.from(new Set(nums));
    if (uniques.length !== 15) {
      setToast({ type: "error", text: "A recomendação deve conter exatamente 15 números únicos." });
      return;
    }
    for (const n of uniques) {
      if (!Number.isInteger(n) || n < 1 || n > 25) {
        setToast({ type: "error", text: "Cada número deve ser inteiro entre 1 e 25." });
        return;
      }
    }

    const payload = {
      numeros: uniques.sort((a, b) => a - b),
      justificativa: (generated.justificativa || "").toString().slice(0, 200),
      source: "ia-generate",
    };

    setSaving(true);
    try {
      const token = localStorage.getItem("lg_token");
      const headers = { "Content-Type": "application/json" };
      if (token) headers["Authorization"] = `Bearer ${token}`;

      const res = await fetch(`${API}/recommendations`, {
        method: "POST",
        headers,
        body: JSON.stringify(payload),
      });

      const text = await res.text();
      let json = null;
      try { json = text ? JSON.parse(text) : null; } catch {}

      if (!res.ok) {
        const msg = (json && (json.message || json.error)) || text || res.statusText || "Erro ao salvar";
        throw new Error(msg);
      }

      setShowSaveConfirm(false);
      setGenerated(null);
      setToast({ type: "success", text: "Recomendação salva com sucesso." });
      await fetchRecommendations();
    } catch (err) {
      console.error("Erro salvar:", err);
      setToast({ type: "error", text: err?.message || "Falha ao salvar" });
    } finally {
      setSaving(false);
    }
  }

  function handleLogout() {
    localStorage.removeItem("lg_logged_in");
    localStorage.removeItem("lg_token");
    setLogged(false);
  }

  if (!logged) return <LoginScreen onLogin={() => setLogged(true)} />;

  return (
    <div className="min-h-screen bg-gradient-to-b from-slate-50 to-white flex items-start justify-center py-10 px-4">
      <div className="w-full max-w-3xl">
        <header className="flex flex-col sm:flex-row items-center justify-between gap-4 mb-8 bg-white/80 border border-slate-100 rounded-2xl p-4 shadow-sm">
          <div className="text-center sm:text-left">
            <h2 className="text-3xl font-bold text-sky-800">Loto Guess</h2>
            <p className="text-sm text-slate-500">Gerador com IA — recomendações salvas</p>
          </div>

          <div className="flex items-center gap-3">
            <button
              onClick={handleGenerate}
              disabled={generating}
              className="inline-flex items-center gap-2 bg-sky-600 text-white px-4 py-2 rounded-lg shadow hover:bg-sky-700 disabled:opacity-50"
            >
              {generating ? "Gerando..." : "Gerar Recomendação"}
            </button>

            <button
              onClick={handleLogout}
              className="text-sm text-slate-600 px-3 py-2 rounded hover:bg-slate-100"
            >
              Sair
            </button>
          </div>
        </header>

        <main>
          <section className="mb-6">
            <div className="flex items-center justify-between mb-3">
              <h3 className="text-xl font-semibold text-sky-800">Recomendações</h3>
              <span className="text-sm text-slate-500">Total: {recommendations.length}</span>
            </div>

            {loading ? (
              <div className="p-6 bg-white rounded-xl shadow text-center">Carregando...</div>
            ) : recommendations.length === 0 ? (
              <div className="p-6 bg-white rounded-xl shadow text-center text-slate-500">Nenhuma recomendação salva.</div>
            ) : (
              <div className="grid gap-4">
                {recommendations.map((r) => (
                  <RecommendationCard key={r.id} rec={r} />
                ))}
              </div>
            )}
          </section>
        </main>

        {/* Modal portal (estilo cookie) */}
        <Modal
          open={showSaveConfirm && Boolean(generated)}
          onClose={() => { setShowSaveConfirm(false); setGenerated(null); }}
        >
          <div className="flex flex-col">
            <div className="mb-3">
              <h4 className="text-lg font-semibold text-slate-800">Recomendação gerada</h4>
              <p className="text-sm text-slate-500">Revise os números e confirme a gravação.</p>
            </div>

            <div className="mb-4">
              <div className="text-base font-medium text-slate-700 break-words">
                {normalizeNumbersField(generated?.numeros || []).map(n => String(n).padStart(2, '0')).join(' - ')}
              </div>
            </div>

            {generated?.justificativa && (
              <div className="text-sm text-slate-600 mb-4">{generated.justificativa}</div>
            )}

            <div className="flex items-center justify-end gap-3">
              <button
                onClick={() => { setShowSaveConfirm(false); setGenerated(null); }}
                className="px-4 py-2 rounded-lg border"
              >
                Fechar
              </button>

              <button
                onClick={async () => { await handleSaveGenerated(); }}
                disabled={saving}
                className="px-4 py-2 rounded-lg bg-sky-600 text-white hover:bg-sky-700 disabled:opacity-60"
              >
                {saving ? "Salvando..." : "Gravar recomendação"}
              </button>
            </div>
          </div>
        </Modal>

        {/* Toast */}
        {toast && (
          <div className={`fixed top-6 right-6 z-50 p-3 rounded-lg text-white shadow ${toast.type === "error" ? "bg-red-600" : "bg-emerald-600"}`}>
            {toast.text}
          </div>
        )}

        <footer className="mt-8 text-center text-xs text-slate-400">Loto Guess — frontend minimal | Mobile & Desktop</footer>
      </div>
    </div>
  );
}
