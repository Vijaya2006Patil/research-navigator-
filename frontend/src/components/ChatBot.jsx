import { useEffect, useRef, useState } from "react";
import { useLocation } from "react-router-dom";
import ReactMarkdown from "react-markdown";
import { api } from "../api.js";
import { useChatContext } from "../chatContext.jsx";

const PAGE_NAMES = {
  "/": "Home",
  "/learn": "Learn",
  "/my-plan": "My Plan",
  "/library": "Library",
  "/saved-plans": "Saved Plans",
};

const SUGGESTIONS = {
  Home: ["How do I start my first research paper?", "What can I do on this platform?"],
  Learn: ["What is the difference between a journal and a conference paper?", "What is a literature review?"],
  "My Plan": ["How do I pick a good research title?", "How do I write a clear problem statement?"],
  Library: ["Which website is best to find free papers?", "How do I read a research paper quickly?"],
  "Saved Plans": ["How do I know if my plan is realistic?", "What should I do after finishing my plan?"],
};

const GREETING = {
  role: "model",
  text: "Hi! I'm your research assistant. Ask me anything about choosing a topic, finding papers, writing, or your plan.",
};

export default function ChatBot() {
  const { pathname } = useLocation();
  const { context } = useChatContext();
  const page = PAGE_NAMES[pathname] || "Home";
  const [open, setOpen] = useState(false);
  const [messages, setMessages] = useState([GREETING]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const endRef = useRef(null);

  useEffect(() => {
    if (open) endRef.current?.scrollIntoView({ behavior: "smooth", block: "end" });
  }, [messages, loading, open]);

  async function send(text) {
    const q = (text ?? input).trim();
    if (!q || loading) return;
    // Send earlier turns only (not the greeting, not error bubbles)
    const history = messages.slice(1).filter((m) => !m.error).slice(-10);
    setMessages((m) => [...m, { role: "user", text: q }]);
    setInput("");
    setLoading(true);
    try {
      const { reply } = await api.chat({ message: q, history, page, context });
      setMessages((m) => [...m, { role: "model", text: reply }]);
    } catch (e) {
      setMessages((m) => [...m, { role: "model", text: e.message, error: true }]);
    } finally {
      setLoading(false);
    }
  }

  function onKeyDown(e) {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      send();
    }
  }

  return (
    <>
      {!open && (
        <button className="chat-fab" onClick={() => setOpen(true)} aria-label="Open AI research assistant">
          Ask AI
        </button>
      )}
      {open && (
        <section className="chat" aria-label="AI research assistant">
          <header className="chat-head">
            <div>
              <strong>Research assistant</strong>
              <span>Powered by Gemini</span>
            </div>
            <button onClick={() => setOpen(false)} aria-label="Close chat">
              &times;
            </button>
          </header>
          <div className="chat-body" aria-live="polite">
            {messages.map((m, i) => (
              <div key={i} className={`bubble ${m.role === "user" ? "me" : "bot"} ${m.error ? "err" : ""}`}>
                {m.role === "user" ? m.text : <ReactMarkdown>{m.text}</ReactMarkdown>}
              </div>
            ))}
            {loading && <div className="bubble bot typing">Thinking...</div>}
            {messages.length === 1 && (
              <div className="chips">
                {(SUGGESTIONS[page] || []).map((s) => (
                  <button key={s} className="chip-btn" onClick={() => send(s)}>
                    {s}
                  </button>
                ))}
              </div>
            )}
            <div ref={endRef} />
          </div>
          <div className="chat-input">
            <textarea
              rows={1}
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={onKeyDown}
              placeholder="Type your question..."
              aria-label="Your question"
              maxLength={3000}
            />
            <button className="btn" onClick={() => send()} disabled={loading || !input.trim()}>
              Send
            </button>
          </div>
        </section>
      )}
    </>
  );
}
