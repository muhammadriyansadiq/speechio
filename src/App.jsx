import { useState, useRef, useEffect } from "react";
import { askGemini, modelName } from "./geminiService";
import "./index.css";

// ============================================================
// SUGGESTION CHIPS - Pehle dikhne wale quick questions
// ============================================================
const SUGGESTIONS = [
  { emoji: "🏙️", text: "Pakistan ki capital kya hai?" },
  { emoji: "💻", text: "JavaScript kya hoti hai? Simple explain karo" },
  { emoji: "🍕", text: "Pizza banana ka tarika batao" },
  { emoji: "😄", text: "Ek funny joke sunao" },
];

// ============================================================
// MAIN APP COMPONENT
// ============================================================
export default function App() {
  // ---- STATE VARIABLES ----
  // useState = React mein data store karne ka tarika
  // Jab state change hoti hai, component re-render hota hai

  const [messages, setMessages] = useState([]);
  // ^ messages = [{role: "user", text: "..."}, {role: "ai", text: "..."}]

  const [input, setInput] = useState("");
  // ^ Input field ki value

  const [loading, setLoading] = useState(false);
  // ^ true = AI soch raha hai (loading dots dikhao)

  // ---- REFS ----
  // useRef = DOM element ko directly pakadne ka tarika
  const chatEndRef = useRef(null);     // Scroll ke liye
  const textareaRef = useRef(null);    // Textarea resize ke liye

  // ---- SCROLL EFFECT ----
  // Jab bhi naya message aaye, neeche scroll karo
  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, loading]);

  // ============================================================
  // SEND MESSAGE FUNCTION
  // ============================================================
  async function sendMessage() {
    const text = input.trim();
    if (!text || loading) return; // Khali ya already loading hai toh kuch mat karo

    // 1. User ka message add karo (UI immediately update ho)
    const newUserMsg = { role: "user", text };
    const updatedMessages = [...messages, newUserMsg];
    setMessages(updatedMessages);
    setInput("");
    setLoading(true);

    // Textarea reset karo
    if (textareaRef.current) textareaRef.current.style.height = "auto";

    try {
      // 2. History ko Gemini API ke format mein convert karo
      // Gemini chahta hai: [{role: "user", parts: [{text: "..."}]}]
      const history = updatedMessages.map((m) => ({
        role: m.role === "user" ? "user" : "model",
        parts: [{ text: m.text }],
      }));

      // 3. API call karo
      const aiReply = await askGemini(history);

      // 4. AI ka jawab messages mein add karo
      setMessages((prev) => [...prev, { role: "ai", text: aiReply }]);

    } catch (error) {
      // 5. Error hone par error message dikhao
      setMessages((prev) => [
        ...prev,
        { role: "ai", text: `⚠️ ${error.message}`, isError: true },
      ]);
    } finally {
      // 6. Loading band karo (chahe success ho ya error)
      setLoading(false);
    }
  }

  // Enter key handle karo
  function handleKeyDown(e) {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      sendMessage();
    }
  }

  // Textarea auto-resize
  function handleInput(e) {
    setInput(e.target.value);
    e.target.style.height = "auto";
    e.target.style.height = e.target.scrollHeight + "px";
  }

  // Suggestion chip click
  function fillSuggestion(text) {
    setInput(text);
    textareaRef.current?.focus();
  }

  // ============================================================
  // JSX - Yeh HTML jaisi syntax hai React mein
  // ============================================================
  return (
    <>
      {/* ---- HEADER ---- */}
      <header className="header">
        <div className="logo">
          <span className="logo-icon">✦</span>
          <span className="logo-text">My AI Assistant</span>
        </div>
        <span className="model-badge">⚡ {modelName}</span>
      </header>

      {/* ---- CHAT AREA ---- */}
      <main className="chat-area">

        {/* Agar koi message nahi toh Welcome Screen dikhao */}
        {messages.length === 0 && (
          <div className="welcome">
            <div className="welcome-emoji">🤖</div>
            <h1>Aap ka AI Assistant</h1>
            <p>Koi bhi sawaal poochein — main jawab deta hoon!</p>
            <div className="chips">
              {SUGGESTIONS.map((s) => (
                <button
                  key={s.text}
                  className="chip"
                  onClick={() => fillSuggestion(s.text)}
                >
                  {s.emoji} {s.text}
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Messages list */}
        {messages.length > 0 && (
          <div className="messages">
            {messages.map((msg, i) => (
              <MessageRow key={i} msg={msg} />
            ))}

            {/* Loading dots - AI soch raha hai */}
            {loading && (
              <div className="msg-row ai">
                <div className="avatar">🤖</div>
                <div className="bubble">
                  <div className="typing">
                    <div className="dot" />
                    <div className="dot" />
                    <div className="dot" />
                  </div>
                </div>
              </div>
            )}
          </div>
        )}

        {/* Scroll anchor - neeche le jaane ke liye */}
        <div ref={chatEndRef} />
      </main>

      {/* ---- INPUT AREA ---- */}
      <footer className="input-area">
        <div className="input-box">
          <textarea
            ref={textareaRef}
            value={input}
            onChange={handleInput}
            onKeyDown={handleKeyDown}
            placeholder="Koi bhi sawaal poochein... (Enter = Send)"
            rows={1}
          />
          <button
            className="send-btn"
            onClick={sendMessage}
            disabled={loading || !input.trim()}
          >
            {/* Send icon */}
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none">
              <path d="M22 2L11 13" stroke="white" strokeWidth="2" strokeLinecap="round"/>
              <path d="M22 2L15 22L11 13L2 9L22 2Z" stroke="white" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
            </svg>
          </button>
        </div>
        <p className="footer-note">⚡ {modelName} · Cheapest Gemini Model</p>
      </footer>
    </>
  );
}

// ============================================================
// MESSAGE ROW COMPONENT - Ek message row
// Separate component banaya taake code clean rahe
// ============================================================
function MessageRow({ msg }) {
  const isUser = msg.role === "user";

  return (
    <div className={`msg-row ${isUser ? "user" : "ai"}`}>
      <div className="avatar">{isUser ? "👤" : "🤖"}</div>
      <div className={`bubble ${msg.isError ? "error" : ""}`}>
        {msg.text}
      </div>
    </div>
  );
}
