import { useState, useRef, useEffect, useCallback } from "react";
import { askGemini, modelName } from "./geminiService";
import "./index.css";

const SUGGESTIONS = [
  { emoji: "🏙️", text: "Pakistan ki capital kya hai?" },
  { emoji: "💻", text: "JavaScript kya hoti hai? Simple explain karo" },
  { emoji: "🍕", text: "Pizza banana ka tarika batao" },
  { emoji: "😄", text: "Ek funny joke sunao" },
];

export default function App() {
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);

  // ---- VOICE STATE ----
  // isRecording = true hone par mic chal raha hai
  const [isRecording, setIsRecording] = useState(false);
  // voiceSupported = false hone par browser support nahi karta
  const [voiceSupported] = useState(() => {
    return "SpeechRecognition" in window || "webkitSpeechRecognition" in window;
  });

  // SpeechRecognition ka object yahan store hoga
  // useRef use kiya taake re-render pe naya object na bane
  const recognitionRef = useRef(null);
  const chatEndRef = useRef(null);
  const textareaRef = useRef(null);

  // ============================================================
  // VOICE SETUP - Component mount hone par ek baar chalega
  // ============================================================
  useEffect(() => {
    // Browser se SpeechRecognition class uthao
    // Chrome mein "webkitSpeechRecognition" hoti hai
    const SpeechRecognition =
      window.SpeechRecognition || window.webkitSpeechRecognition;

    if (!SpeechRecognition) return; // Browser support nahi karta

    // Naya recognition object banao
    const recognition = new SpeechRecognition();

    // Settings
    recognition.lang = "en-US";         // Urdu/Roman Urdu samjhe (ya "en-US" bhi chalega)
    recognition.continuous = true;       // Ek sentence ke baad bhi sunta rahe
    recognition.interimResults = true;   // Incomplete words bhi dikhao (live preview)

    // ---- EVENT: Jab koi result aata hai ----
    recognition.onresult = (event) => {
      let finalText = "";  // Confirmed text
      let interimText = "";  // Abhi bol rahe hain

      // Tamam results loop karo
      for (let i = event.resultIndex; i < event.results.length; i++) {
        const transcript = event.results[i][0].transcript;
        if (event.results[i].isFinal) {
          finalText += transcript + " "; // Pakka text
        } else {
          interimText += transcript;     // Abhi chal raha hai
        }
      }

      // Input mein add karo
      // setInput ke andar prev use kiya taake pehle ka text na jaaye
      if (finalText) {
        setInput((prev) => prev + finalText);
        // Textarea height update karo
        setTimeout(() => {
          if (textareaRef.current) {
            textareaRef.current.style.height = "auto";
            textareaRef.current.style.height = textareaRef.current.scrollHeight + "px";
          }
        }, 0);
      }
    };

    // ---- EVENT: Koi error aaye ----
    recognition.onerror = (event) => {
      console.error("Voice error:", event.error);
      setIsRecording(false);
    };

    // ---- EVENT: Jab recording khatam ho ----
    recognition.onend = () => {
      setIsRecording(false);
    };

    // Ref mein save karo
    recognitionRef.current = recognition;

    // Component unmount hone par cleanup
    return () => {
      recognition.abort();
    };
  }, []);

  // ============================================================
  // RECORDING START / STOP
  // ============================================================
  const toggleRecording = useCallback(() => {
    if (!recognitionRef.current) return;

    if (isRecording) {
      // STOP: Recording band karo
      recognitionRef.current.stop();
      setIsRecording(false);
    } else {
      // START: Recording shuru karo
      recognitionRef.current.start();
      setIsRecording(true);
    }
  }, [isRecording]);

  // ============================================================
  // SCROLL
  // ============================================================
  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, loading]);

  // ============================================================
  // SEND MESSAGE
  // ============================================================
  async function sendMessage() {
    const text = input.trim();
    if (!text || loading) return;

    // Agar recording chal rahi hai toh band karo
    if (isRecording) {
      recognitionRef.current?.stop();
      setIsRecording(false);
    }

    const newUserMsg = { role: "user", text };
    const updatedMessages = [...messages, newUserMsg];
    setMessages(updatedMessages);
    setInput("");
    setLoading(true);
    if (textareaRef.current) textareaRef.current.style.height = "auto";

    try {
      const history = updatedMessages.map((m) => ({
        role: m.role === "user" ? "user" : "model",
        parts: [{ text: m.text }],
      }));
      const aiReply = await askGemini(history);
      setMessages((prev) => [...prev, { role: "ai", text: aiReply }]);
    } catch (error) {
      setMessages((prev) => [
        ...prev,
        { role: "ai", text: `⚠️ ${error.message}`, isError: true },
      ]);
    } finally {
      setLoading(false);
    }
  }

  function handleKeyDown(e) {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      sendMessage();
    }
  }

  function handleInput(e) {
    setInput(e.target.value);
    e.target.style.height = "auto";
    e.target.style.height = e.target.scrollHeight + "px";
  }

  function fillSuggestion(text) {
    setInput(text);
    textareaRef.current?.focus();
  }

  // ============================================================
  // JSX
  // ============================================================
  return (
    <>
      {/* HEADER */}
      <header className="header">
        <div className="logo">
          <span className="logo-icon">✦</span>
          <span className="logo-text">My AI Assistant</span>
        </div>
        <span className="model-badge">⚡ {modelName}</span>
      </header>

      {/* CHAT AREA */}
      <main className="chat-area">
        {messages.length === 0 && (
          <div className="welcome">
            <div className="welcome-emoji">🤖</div>
            <h1>Aap ka AI Assistant</h1>
            <p>Koi bhi sawaal poochein — main jawab deta hoon!</p>
            <div className="chips">
              {SUGGESTIONS.map((s) => (
                <button key={s.text} className="chip" onClick={() => fillSuggestion(s.text)}>
                  {s.emoji} {s.text}
                </button>
              ))}
            </div>
          </div>
        )}

        {messages.length > 0 && (
          <div className="messages">
            {messages.map((msg, i) => (
              <MessageRow key={i} msg={msg} />
            ))}
            {loading && (
              <div className="msg-row ai">
                <div className="avatar">🤖</div>
                <div className="bubble">
                  <div className="typing">
                    <div className="dot" /><div className="dot" /><div className="dot" />
                  </div>
                </div>
              </div>
            )}
          </div>
        )}
        <div ref={chatEndRef} />
      </main>

      {/* INPUT AREA */}
      <footer className="input-area">
        <div className="input-box">

          {/* VOICE BUTTON - Mic icon */}
          {voiceSupported && (
            <button
              className={`mic-btn ${isRecording ? "recording" : ""}`}
              onClick={toggleRecording}
              title={isRecording ? "Stop Recording" : "Start Voice Input"}
            >
              {isRecording ? (
                /* Stop icon - jab recording chal rahi ho */
                <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor">
                  <rect x="6" y="6" width="12" height="12" rx="2" />
                </svg>
              ) : (
                /* Mic icon - jab recording nahi chal rahi */
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <path d="M12 1a3 3 0 0 0-3 3v8a3 3 0 0 0 6 0V4a3 3 0 0 0-3-3z" />
                  <path d="M19 10v2a7 7 0 0 1-14 0v-2" />
                  <line x1="12" y1="19" x2="12" y2="23" />
                  <line x1="8" y1="23" x2="16" y2="23" />
                </svg>
              )}
            </button>
          )}

          <textarea
            ref={textareaRef}
            value={input}
            onChange={handleInput}
            onKeyDown={handleKeyDown}
            placeholder={
              isRecording
                ? "🔴 Bol rahe hain... (Stop ke liye mic dobara dabayein)"
                : "Koi bhi sawaal poochein... (Enter = Send)"
            }
            rows={1}
          />

          <button
            className="send-btn"
            onClick={sendMessage}
            disabled={loading || !input.trim()}
          >
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none">
              <path d="M22 2L11 13" stroke="white" strokeWidth="2" strokeLinecap="round" />
              <path d="M22 2L15 22L11 13L2 9L22 2Z" stroke="white" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </button>
        </div>

        {/* Recording status */}
        {isRecording && (
          <div className="recording-status">
            <span className="rec-dot" />
            Recording chal rahi hai... — Ruk jaane ke liye Stop dabayein
          </div>
        )}

        <p className="footer-note">⚡ {modelName} · Voice input available</p>
      </footer>
    </>
  );
}

function MessageRow({ msg }) {
  const isUser = msg.role === "user";
  return (
    <div className={`msg-row ${isUser ? "user" : "ai"}`}>
      <div className="avatar">{isUser ? "👤" : "🤖"}</div>
      <div className={`bubble ${msg.isError ? "error" : ""}`}>{msg.text}</div>
    </div>
  );
}
