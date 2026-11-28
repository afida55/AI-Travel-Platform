import ReactMarkdown from "react-markdown";
import { useState, useRef, useEffect, useContext } from "react";
import { API } from "../services/api";
import { AuthContext } from "../context/AuthContext.jsx";
import "./AIChatBox.css";

export default function AIChatBox() {
  const { user, requireAuth } = useContext(AuthContext);
  const [isOpen, setIsOpen] = useState(false);

  const [messages, setMessages] = useState([
    {
      role: "assistant",
      content:
        "Hello! 👋 Welcome to Wanderly. I'm your AI travel assistant. Where would you like to explore?",
    },
  ]);

  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const messagesEndRef = useRef(null);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, loading, isOpen]);

  // Remove unnecessary blank lines from AI responses.
  const formatMessage = (content) => {
    return content
      .replace(/\r\n/g, "\n")
      .replace(/\n[ \t]*\n+/g, "\n")
      .replace(/&#x20;/g, " ")
      .trim();
  };

  const sendMessage = async () => {
    if (!requireAuth()) return;

    const message = input.trim();

    if (!message || loading) return;

    const history = messages
      .filter(
        (item) =>
          item.role === "user" || item.role === "assistant"
      )
      .slice(1)
      .map(({ role, content }) => ({ role, content }));

    setMessages((prev) => [
      ...prev,
      { role: "user", content: message },
    ]);

    setInput("");
    setLoading(true);

    try {
      const response = await API.chat(message, history);

      setMessages((prev) => [
        ...prev,
        {
          role: "assistant",
          content:
            response.reply ||
            "Sorry, I couldn't generate a response.",
        },
      ]);
    } catch (error) {
      setMessages((prev) => [
        ...prev,
        {
          role: "assistant",
          content: "Sorry, something went wrong. Please try again.",
        },
      ]);
    } finally {
      setLoading(false);
    }
  };

  const handleKeyDown = (event) => {
    if (event.key === "Enter" && !event.shiftKey) {
      event.preventDefault();
      sendMessage();
    }
  };

  return (
    <div className="wanderly-chat">
      {isOpen && (
        <div className="chat-panel">
          <div className="chat-header">
            <div className="chat-header-info">
              <div className="chat-avatar">✈</div>

              <div>
                <h3>Wanderly Assistant</h3>
                <span>● Online · Ready to help</span>
              </div>
            </div>

            <button
              className="chat-close"
              onClick={() => setIsOpen(false)}
              aria-label="Close chat"
            >
              ×
            </button>
          </div>

          <div className="chat-messages">
            {messages.map((item, index) => (
              <div
                key={index}
                className={`chat-message ${item.role}`}
              >
                <div className="message-bubble">
                  {item.role === "assistant" ? (
                    <ReactMarkdown>
                      {formatMessage(item.content)}
                    </ReactMarkdown>
                  ) : (
                    item.content
                  )}
                </div>
              </div>
            ))}

            {loading && (
              <div className="chat-message assistant">
                <div className="message-bubble typing">
                  Thinking...
                </div>
              </div>
            )}

            <div ref={messagesEndRef} />
          </div>

          <div className="chat-input-area">
            <textarea
              value={input}
              onChange={(event) => setInput(event.target.value)}
              onKeyDown={handleKeyDown}
              placeholder="Ask me about your next trip..."
              rows={1}
              disabled={loading}
            />

            <button
              className="chat-send"
              onClick={sendMessage}
              disabled={!input.trim() || loading}
              aria-label="Send message"
            >
              ➤
            </button>
          </div>

          <div className="chat-footer">
            Powered by Wanderly AI
          </div>
        </div>
      )}

      <button
        className={`chat-toggle ${isOpen ? "active" : ""}`}
        onClick={() => setIsOpen((prev) => !prev)}
        aria-label="Open travel assistant"
      >
        {isOpen ? "×" : "✈"}
      </button>
    </div>
  );
}
