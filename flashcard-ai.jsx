import { useState, useRef } from "react";

const TABS = ["upload", "flashcards", "review"];

const sampleText = `Machine Learning (ML) là một nhánh của trí tuệ nhân tạo (AI) cho phép máy tính học hỏi từ dữ liệu mà không cần được lập trình tường minh. 

Supervised Learning (Học có giám sát) là phương pháp học trong đó mô hình được huấn luyện trên dữ liệu đã được gán nhãn. Ví dụ: phân loại email spam, dự đoán giá nhà.

Unsupervised Learning (Học không giám sát) là phương pháp học trong đó mô hình tự tìm kiếm cấu trúc ẩn trong dữ liệu không có nhãn. Ví dụ: phân cụm khách hàng.

Neural Network (Mạng nơ-ron) là một mô hình tính toán được lấy cảm hứng từ não người, bao gồm nhiều lớp neuron kết nối với nhau để xử lý thông tin phức tạp.

Overfitting là hiện tượng mô hình học quá kỹ dữ liệu huấn luyện đến mức không thể tổng quát hóa cho dữ liệu mới. Giải pháp: regularization, dropout, cross-validation.`;

export default function App() {
  const [tab, setTab] = useState("upload");
  const [text, setText] = useState("");
  const [flashcards, setFlashcards] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [cardType, setCardType] = useState("qa"); // qa | cloze | keyword
  const [difficulty, setDifficulty] = useState("all");
  const [currentCard, setCurrentCard] = useState(0);
  const [flipped, setFlipped] = useState(false);
  const [scores, setScores] = useState({});
  const fileRef = useRef();

  const handleFile = (e) => {
    const file = e.target.files[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (ev) => setText(ev.target.result);
    reader.readAsText(file);
  };

  const generateFlashcards = async () => {
    if (!text.trim()) return;
    setLoading(true);
    setError("");
    setFlashcards([]);
    try {
      const typeDesc =
        cardType === "qa"
          ? "câu hỏi - câu trả lời (Q&A)"
          : cardType === "cloze"
          ? "điền vào chỗ trống (cloze deletion) - câu có ___ và đáp án"
          : "từ khóa - định nghĩa";

      const prompt = `Hãy tạo 8 flashcard dạng ${typeDesc} từ văn bản sau. 
Phân loại mỗi flashcard theo độ khó: easy/medium/hard.
Trả về JSON array với format:
[{"front": "...", "back": "...", "difficulty": "easy|medium|hard", "type": "${cardType}"}]
Chỉ trả về JSON, không có text khác.

Văn bản:
${text.slice(0, 3000)}`;

      const res = await fetch("https://api.anthropic.com/v1/messages", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          model: "claude-sonnet-4-20250514",
          max_tokens: 1000,
          messages: [{ role: "user", content: prompt }],
        }),
      });

      const data = await res.json();
      const raw = data.content.map((b) => b.text || "").join("");
      const clean = raw.replace(/```json|```/g, "").trim();
      const parsed = JSON.parse(clean);
      setFlashcards(parsed);
      setCurrentCard(0);
      setFlipped(false);
      setScores({});
      setTab("flashcards");
    } catch (e) {
      setError("Lỗi tạo flashcard. Vui lòng thử lại.");
    }
    setLoading(false);
  };

  const filtered =
    difficulty === "all"
      ? flashcards
      : flashcards.filter((c) => c.difficulty === difficulty);

  const diffColor = { easy: "#22c55e", medium: "#f59e0b", hard: "#ef4444" };
  const diffLabel = { easy: "Dễ", medium: "TB", hard: "Khó" };

  const scoreCard = (id, val) => {
    setScores((s) => ({ ...s, [id]: val }));
    setTimeout(() => {
      setFlipped(false);
      setCurrentCard((c) => Math.min(c + 1, filtered.length - 1));
    }, 300);
  };

  const knownCount = Object.values(scores).filter((v) => v === "know").length;
  const reviewCount = Object.values(scores).filter((v) => v === "review").length;

  return (
    <div style={{ minHeight: "100vh", background: "#0a0a0f", color: "#e8e4f0", fontFamily: "'Georgia', serif", position: "relative", overflow: "hidden" }}>
      {/* Ambient background */}
      <div style={{ position: "fixed", inset: 0, pointerEvents: "none", zIndex: 0 }}>
        <div style={{ position: "absolute", top: "-20%", left: "-10%", width: "60vw", height: "60vw", borderRadius: "50%", background: "radial-gradient(circle, rgba(139,92,246,0.12) 0%, transparent 70%)" }} />
        <div style={{ position: "absolute", bottom: "-20%", right: "-10%", width: "50vw", height: "50vw", borderRadius: "50%", background: "radial-gradient(circle, rgba(236,72,153,0.08) 0%, transparent 70%)" }} />
      </div>

      <div style={{ position: "relative", zIndex: 1, maxWidth: 840, margin: "0 auto", padding: "32px 20px" }}>
        {/* Header */}
        <div style={{ marginBottom: 36, textAlign: "center" }}>
          <div style={{ fontSize: 11, letterSpacing: "0.3em", color: "#8b5cf6", textTransform: "uppercase", marginBottom: 10 }}>AI-Powered Learning</div>
          <h1 style={{ fontSize: "clamp(2rem, 5vw, 3.2rem)", fontWeight: 700, margin: 0, background: "linear-gradient(135deg, #e8e4f0 30%, #a78bfa)", WebkitBackgroundClip: "text", WebkitTextFillColor: "transparent", lineHeight: 1.2 }}>
            FlashCard<span style={{ fontStyle: "italic" }}>AI</span>
          </h1>
          <p style={{ color: "#6b7280", fontSize: 15, marginTop: 8 }}>Upload văn bản → AI tạo flashcard thông minh</p>
        </div>

        {/* Stats bar */}
        {flashcards.length > 0 && (
          <div style={{ display: "flex", gap: 12, marginBottom: 24, justifyContent: "center" }}>
            {[
              { label: "Tổng thẻ", val: flashcards.length, color: "#8b5cf6" },
              { label: "Đã biết", val: knownCount, color: "#22c55e" },
              { label: "Cần ôn", val: reviewCount, color: "#f59e0b" },
            ].map((s) => (
              <div key={s.label} style={{ background: "rgba(255,255,255,0.05)", border: "1px solid rgba(255,255,255,0.1)", borderRadius: 12, padding: "10px 20px", textAlign: "center", minWidth: 80 }}>
                <div style={{ fontSize: 22, fontWeight: 700, color: s.color }}>{s.val}</div>
                <div style={{ fontSize: 11, color: "#6b7280", letterSpacing: "0.05em" }}>{s.label}</div>
              </div>
            ))}
          </div>
        )}

        {/* Nav */}
        <div style={{ display: "flex", gap: 4, background: "rgba(255,255,255,0.04)", borderRadius: 14, padding: 4, marginBottom: 28, border: "1px solid rgba(255,255,255,0.08)" }}>
          {[
            { id: "upload", label: "📄 Nhập văn bản" },
            { id: "flashcards", label: `🃏 Flashcards${flashcards.length ? ` (${flashcards.length})` : ""}` },
            { id: "review", label: "🔄 Ôn tập" },
          ].map((t) => (
            <button
              key={t.id}
              onClick={() => setTab(t.id)}
              style={{
                flex: 1, padding: "10px 12px", borderRadius: 10, border: "none", cursor: "pointer", fontSize: 13, fontFamily: "inherit", fontWeight: 600, transition: "all 0.2s",
                background: tab === t.id ? "linear-gradient(135deg, #7c3aed, #a855f7)" : "transparent",
                color: tab === t.id ? "#fff" : "#6b7280",
                boxShadow: tab === t.id ? "0 4px 15px rgba(124,58,237,0.4)" : "none",
              }}
            >{t.label}</button>
          ))}
        </div>

        {/* UPLOAD TAB */}
        {tab === "upload" && (
          <div>
            {/* Card type selector */}
            <div style={{ marginBottom: 20 }}>
              <div style={{ fontSize: 12, color: "#6b7280", letterSpacing: "0.1em", textTransform: "uppercase", marginBottom: 10 }}>Loại flashcard</div>
              <div style={{ display: "flex", gap: 8 }}>
                {[
                  { id: "qa", label: "❓ Q&A", desc: "Câu hỏi - Trả lời" },
                  { id: "cloze", label: "✏️ Cloze", desc: "Điền chỗ trống" },
                  { id: "keyword", label: "🏷️ Từ khóa", desc: "Keyword - Định nghĩa" },
                ].map((t) => (
                  <button
                    key={t.id}
                    onClick={() => setCardType(t.id)}
                    style={{
                      flex: 1, padding: "12px 8px", borderRadius: 10, border: `1.5px solid ${cardType === t.id ? "#8b5cf6" : "rgba(255,255,255,0.1)"}`,
                      background: cardType === t.id ? "rgba(139,92,246,0.15)" : "rgba(255,255,255,0.03)",
                      color: cardType === t.id ? "#c4b5fd" : "#6b7280", cursor: "pointer", fontFamily: "inherit", transition: "all 0.2s",
                    }}
                  >
                    <div style={{ fontSize: 18 }}>{t.label.split(" ")[0]}</div>
                    <div style={{ fontSize: 12, fontWeight: 700, marginTop: 2 }}>{t.label.split(" ").slice(1).join(" ")}</div>
                    <div style={{ fontSize: 10, marginTop: 3, opacity: 0.7 }}>{t.desc}</div>
                  </button>
                ))}
              </div>
            </div>

            {/* Text area */}
            <div style={{ position: "relative", marginBottom: 16 }}>
              <textarea
                value={text}
                onChange={(e) => setText(e.target.value)}
                placeholder="Dán văn bản vào đây (bài giảng, sách, bài báo...)&#10;&#10;Hoặc nhấn nút bên dưới để dùng văn bản mẫu về Machine Learning →"
                style={{
                  width: "100%", minHeight: 240, padding: 18, boxSizing: "border-box",
                  background: "rgba(255,255,255,0.04)", border: "1.5px solid rgba(255,255,255,0.1)",
                  borderRadius: 14, color: "#e8e4f0", fontFamily: "inherit", fontSize: 14, lineHeight: 1.7,
                  resize: "vertical", outline: "none", transition: "border-color 0.2s",
                }}
                onFocus={(e) => (e.target.style.borderColor = "#7c3aed")}
                onBlur={(e) => (e.target.style.borderColor = "rgba(255,255,255,0.1)")}
              />
              {text && (
                <div style={{ position: "absolute", bottom: 12, right: 12, fontSize: 11, color: "#4b5563", background: "#0a0a0f", padding: "2px 8px", borderRadius: 6 }}>
                  {text.length} ký tự
                </div>
              )}
            </div>

            <div style={{ display: "flex", gap: 10, marginBottom: 24 }}>
              <button
                onClick={() => fileRef.current.click()}
                style={{ flex: 1, padding: "12px", borderRadius: 10, border: "1.5px dashed rgba(255,255,255,0.2)", background: "transparent", color: "#9ca3af", cursor: "pointer", fontFamily: "inherit", fontSize: 13, transition: "all 0.2s" }}
                onMouseEnter={(e) => { e.target.style.borderColor = "#8b5cf6"; e.target.style.color = "#c4b5fd"; }}
                onMouseLeave={(e) => { e.target.style.borderColor = "rgba(255,255,255,0.2)"; e.target.style.color = "#9ca3af"; }}
              >
                📎 Upload file (.txt, .md)
              </button>
              <input ref={fileRef} type="file" accept=".txt,.md" onChange={handleFile} style={{ display: "none" }} />
              <button
                onClick={() => setText(sampleText)}
                style={{ padding: "12px 16px", borderRadius: 10, border: "1.5px solid rgba(255,255,255,0.1)", background: "rgba(255,255,255,0.04)", color: "#9ca3af", cursor: "pointer", fontFamily: "inherit", fontSize: 13, whiteSpace: "nowrap" }}
              >
                Dùng văn bản mẫu
              </button>
            </div>

            {error && <div style={{ color: "#ef4444", fontSize: 13, marginBottom: 14, padding: "10px 14px", background: "rgba(239,68,68,0.1)", borderRadius: 8 }}>{error}</div>}

            <button
              onClick={generateFlashcards}
              disabled={!text.trim() || loading}
              style={{
                width: "100%", padding: "16px", borderRadius: 12, border: "none", cursor: text.trim() && !loading ? "pointer" : "not-allowed",
                background: text.trim() && !loading ? "linear-gradient(135deg, #7c3aed, #a855f7, #ec4899)" : "rgba(255,255,255,0.05)",
                color: text.trim() && !loading ? "#fff" : "#4b5563", fontSize: 16, fontWeight: 700, fontFamily: "inherit",
                boxShadow: text.trim() && !loading ? "0 8px 30px rgba(124,58,237,0.4)" : "none",
                transition: "all 0.3s", letterSpacing: "0.03em",
              }}
            >
              {loading ? (
                <span style={{ display: "flex", alignItems: "center", justifyContent: "center", gap: 10 }}>
                  <span style={{ display: "inline-block", width: 18, height: 18, border: "2px solid rgba(255,255,255,0.3)", borderTopColor: "#fff", borderRadius: "50%", animation: "spin 0.8s linear infinite" }} />
                  AI đang tạo flashcard...
                </span>
              ) : "✨ Tạo Flashcard với AI"}
            </button>
            <style>{`@keyframes spin { to { transform: rotate(360deg) } }`}</style>
          </div>
        )}

        {/* FLASHCARDS TAB */}
        {tab === "flashcards" && (
          <div>
            {flashcards.length === 0 ? (
              <div style={{ textAlign: "center", padding: "60px 20px", color: "#4b5563" }}>
                <div style={{ fontSize: 48, marginBottom: 16 }}>🃏</div>
                <p>Chưa có flashcard. Hãy upload văn bản và tạo flashcard trước!</p>
                <button onClick={() => setTab("upload")} style={{ marginTop: 16, padding: "10px 24px", borderRadius: 8, border: "1px solid #7c3aed", background: "transparent", color: "#a78bfa", cursor: "pointer", fontFamily: "inherit" }}>
                  → Nhập văn bản
                </button>
              </div>
            ) : (
              <>
                {/* Difficulty filter */}
                <div style={{ display: "flex", gap: 8, marginBottom: 20 }}>
                  {["all", "easy", "medium", "hard"].map((d) => (
                    <button
                      key={d}
                      onClick={() => setDifficulty(d)}
                      style={{
                        padding: "6px 14px", borderRadius: 20, border: `1px solid ${difficulty === d ? (diffColor[d] || "#8b5cf6") : "rgba(255,255,255,0.1)"}`,
                        background: difficulty === d ? `${(diffColor[d] || "#7c3aed")}22` : "transparent",
                        color: difficulty === d ? (diffColor[d] || "#c4b5fd") : "#6b7280",
                        cursor: "pointer", fontFamily: "inherit", fontSize: 12, fontWeight: 600,
                      }}
                    >
                      {d === "all" ? "Tất cả" : diffLabel[d]}
                      {" "}({d === "all" ? flashcards.length : flashcards.filter((c) => c.difficulty === d).length})
                    </button>
                  ))}
                </div>

                {/* Cards grid */}
                <div style={{ display: "grid", gap: 14 }}>
                  {filtered.map((card, i) => (
                    <div
                      key={i}
                      style={{
                        background: "rgba(255,255,255,0.04)", border: "1px solid rgba(255,255,255,0.08)",
                        borderRadius: 14, padding: 20, transition: "border-color 0.2s",
                        borderLeft: `3px solid ${diffColor[card.difficulty] || "#8b5cf6"}`,
                      }}
                      onMouseEnter={(e) => (e.currentTarget.style.borderColor = "rgba(139,92,246,0.4)")}
                      onMouseLeave={(e) => (e.currentTarget.style.borderColor = "rgba(255,255,255,0.08)")}
                    >
                      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: 10 }}>
                        <span style={{ fontSize: 10, letterSpacing: "0.1em", textTransform: "uppercase", color: "#6b7280" }}>
                          {card.type === "qa" ? "Q&A" : card.type === "cloze" ? "Cloze" : "Từ khóa"} #{i + 1}
                        </span>
                        <span style={{ fontSize: 11, padding: "2px 8px", borderRadius: 10, background: `${diffColor[card.difficulty]}22`, color: diffColor[card.difficulty], fontWeight: 700 }}>
                          {diffLabel[card.difficulty]}
                        </span>
                      </div>
                      <div style={{ fontWeight: 600, fontSize: 15, marginBottom: 10, color: "#e8e4f0", lineHeight: 1.5 }}>{card.front}</div>
                      <div style={{ height: 1, background: "rgba(255,255,255,0.06)", margin: "10px 0" }} />
                      <div style={{ fontSize: 14, color: "#a78bfa", lineHeight: 1.6 }}>{card.back}</div>
                    </div>
                  ))}
                </div>

                <button
                  onClick={() => { setCurrentCard(0); setFlipped(false); setTab("review"); }}
                  style={{ marginTop: 20, width: "100%", padding: "14px", borderRadius: 12, border: "none", background: "linear-gradient(135deg, #7c3aed, #a855f7)", color: "#fff", fontSize: 15, fontWeight: 700, cursor: "pointer", fontFamily: "inherit" }}
                >
                  🔄 Bắt đầu ôn tập →
                </button>
              </>
            )}
          </div>
        )}

        {/* REVIEW TAB */}
        {tab === "review" && (
          <div>
            {filtered.length === 0 ? (
              <div style={{ textAlign: "center", padding: "60px 20px", color: "#4b5563" }}>
                <div style={{ fontSize: 48, marginBottom: 16 }}>📚</div>
                <p>Chưa có flashcard để ôn tập.</p>
              </div>
            ) : currentCard >= filtered.length ? (
              <div style={{ textAlign: "center", padding: "60px 20px" }}>
                <div style={{ fontSize: 56, marginBottom: 16 }}>🎉</div>
                <h2 style={{ fontSize: 28, fontWeight: 700, marginBottom: 8, color: "#c4b5fd" }}>Hoàn thành!</h2>
                <p style={{ color: "#6b7280", marginBottom: 28 }}>Bạn đã ôn tập {filtered.length} flashcard</p>
                <div style={{ display: "flex", gap: 16, justifyContent: "center", marginBottom: 32 }}>
                  <div style={{ textAlign: "center" }}>
                    <div style={{ fontSize: 32, fontWeight: 700, color: "#22c55e" }}>{knownCount}</div>
                    <div style={{ fontSize: 12, color: "#6b7280" }}>Đã biết ✓</div>
                  </div>
                  <div style={{ textAlign: "center" }}>
                    <div style={{ fontSize: 32, fontWeight: 700, color: "#f59e0b" }}>{reviewCount}</div>
                    <div style={{ fontSize: 12, color: "#6b7280" }}>Cần ôn lại</div>
                  </div>
                </div>
                <button
                  onClick={() => { setCurrentCard(0); setFlipped(false); setScores({}); }}
                  style={{ padding: "14px 32px", borderRadius: 12, border: "none", background: "linear-gradient(135deg, #7c3aed, #a855f7)", color: "#fff", fontSize: 15, fontWeight: 700, cursor: "pointer", fontFamily: "inherit" }}
                >
                  🔄 Ôn tập lại
                </button>
              </div>
            ) : (
              <div>
                {/* Progress */}
                <div style={{ marginBottom: 20 }}>
                  <div style={{ display: "flex", justifyContent: "space-between", fontSize: 12, color: "#6b7280", marginBottom: 8 }}>
                    <span>{currentCard + 1} / {filtered.length}</span>
                    <span style={{ color: diffColor[filtered[currentCard]?.difficulty] }}>{diffLabel[filtered[currentCard]?.difficulty]}</span>
                  </div>
                  <div style={{ height: 4, background: "rgba(255,255,255,0.08)", borderRadius: 2, overflow: "hidden" }}>
                    <div style={{ height: "100%", width: `${((currentCard + 1) / filtered.length) * 100}%`, background: "linear-gradient(90deg, #7c3aed, #ec4899)", borderRadius: 2, transition: "width 0.4s ease" }} />
                  </div>
                </div>

                {/* Flip card */}
                <div
                  onClick={() => setFlipped((f) => !f)}
                  style={{ cursor: "pointer", perspective: 1000, marginBottom: 20 }}
                >
                  <div style={{
                    position: "relative", minHeight: 220, transformStyle: "preserve-3d",
                    transition: "transform 0.5s cubic-bezier(0.4,0,0.2,1)",
                    transform: flipped ? "rotateY(180deg)" : "rotateY(0deg)",
                  }}>
                    {/* Front */}
                    <div style={{
                      position: "absolute", inset: 0, backfaceVisibility: "hidden",
                      background: "linear-gradient(135deg, rgba(124,58,237,0.15), rgba(168,85,247,0.08))",
                      border: "1.5px solid rgba(124,58,237,0.3)", borderRadius: 18,
                      display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center",
                      padding: 32, textAlign: "center",
                    }}>
                      <div style={{ fontSize: 11, letterSpacing: "0.2em", color: "#7c3aed", textTransform: "uppercase", marginBottom: 16 }}>Câu hỏi</div>
                      <div style={{ fontSize: 20, fontWeight: 600, lineHeight: 1.6, color: "#e8e4f0" }}>{filtered[currentCard]?.front}</div>
                      <div style={{ position: "absolute", bottom: 16, fontSize: 12, color: "#4b5563" }}>👆 Nhấn để lật</div>
                    </div>
                    {/* Back */}
                    <div style={{
                      position: "absolute", inset: 0, backfaceVisibility: "hidden", transform: "rotateY(180deg)",
                      background: "linear-gradient(135deg, rgba(236,72,153,0.12), rgba(168,85,247,0.08))",
                      border: "1.5px solid rgba(236,72,153,0.25)", borderRadius: 18,
                      display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center",
                      padding: 32, textAlign: "center",
                    }}>
                      <div style={{ fontSize: 11, letterSpacing: "0.2em", color: "#ec4899", textTransform: "uppercase", marginBottom: 16 }}>Đáp án</div>
                      <div style={{ fontSize: 17, lineHeight: 1.7, color: "#e8e4f0" }}>{filtered[currentCard]?.back}</div>
                    </div>
                  </div>
                </div>

                {/* Buttons */}
                {flipped && (
                  <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}>
                    <button
                      onClick={() => scoreCard(currentCard, "review")}
                      style={{ padding: "14px", borderRadius: 12, border: "1.5px solid rgba(245,158,11,0.4)", background: "rgba(245,158,11,0.1)", color: "#fbbf24", cursor: "pointer", fontFamily: "inherit", fontSize: 14, fontWeight: 700, transition: "all 0.2s" }}
                      onMouseEnter={(e) => (e.target.style.background = "rgba(245,158,11,0.2)")}
                      onMouseLeave={(e) => (e.target.style.background = "rgba(245,158,11,0.1)")}
                    >
                      🔁 Cần ôn lại
                    </button>
                    <button
                      onClick={() => scoreCard(currentCard, "know")}
                      style={{ padding: "14px", borderRadius: 12, border: "1.5px solid rgba(34,197,94,0.4)", background: "rgba(34,197,94,0.1)", color: "#4ade80", cursor: "pointer", fontFamily: "inherit", fontSize: 14, fontWeight: 700, transition: "all 0.2s" }}
                      onMouseEnter={(e) => (e.target.style.background = "rgba(34,197,94,0.2)")}
                      onMouseLeave={(e) => (e.target.style.background = "rgba(34,197,94,0.1)")}
                    >
                      ✓ Đã biết!
                    </button>
                  </div>
                )}

                {!flipped && (
                  <button
                    onClick={() => setFlipped(true)}
                    style={{ width: "100%", padding: "14px", borderRadius: 12, border: "1.5px solid rgba(139,92,246,0.4)", background: "rgba(139,92,246,0.1)", color: "#c4b5fd", cursor: "pointer", fontFamily: "inherit", fontSize: 14, fontWeight: 700 }}
                  >
                    👀 Xem đáp án
                  </button>
                )}
              </div>
            )}
          </div>
        )}

        {/* Footer */}
        <div style={{ marginTop: 40, textAlign: "center", fontSize: 12, color: "#374151" }}>
          Powered by Claude AI • FlashCardAI v1.0
        </div>
      </div>
    </div>
  );
}
