import { useEffect, useRef, useState } from 'react';
import { QUICK_QUESTIONS, generateAiChatAnswer } from '../data/chatData';

export default function AiChatDrawer({
  open,
  onClose,
  context,
  initialPrompt,
  onSaveConversation,
}) {
  const [input, setInput] = useState('');
  const [messages, setMessages] = useState([]);
  const endRef = useRef(null);

  useEffect(() => {
    if (!open) return;
    const onEsc = e => {
      if (e.key === 'Escape') onClose();
    };
    document.addEventListener('keydown', onEsc);
    return () => document.removeEventListener('keydown', onEsc);
  }, [open, onClose]);

  useEffect(() => {
    if (open && initialPrompt) {
      handleSend(initialPrompt);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, initialPrompt]);

  useEffect(() => {
    if (messages.length) {
      endRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    }
  }, [messages.length]);

  const handleSend = questionText => {
    const text = (questionText ?? input).trim();
    if (!text) return;
    const answer = generateAiChatAnswer(text, context);
    const nextMessages = [
      ...messages,
      { role: 'user', content: text },
      { role: 'assistant', ...answer },
    ];
    setMessages(nextMessages);
    setInput('');
    onSaveConversation?.({
      title: text.slice(0, 34) + (text.length > 34 ? '…' : ''),
      scope: `${context.periodLabel} · ${context.compareLabel} · ${context.activeMenuLabel}`,
      messages: nextMessages,
    });
  };

  if (!open) return null;

  return (
    <aside className="ml-drawer" aria-label="공통 AI 데이터 챗">
      <div className="ml-drawer-head">
        <div>
          <span className="ml-drawer-eyebrow">MAEIL × SELEX AI COPILOT</span>
          <h2>공통 AI 데이터 챗</h2>
          <p>{context.activeMenuLabel} · {context.periodLabel}</p>
        </div>
        <button type="button" className="ml-drawer-close" onClick={onClose} aria-label="AI 챗 닫기">
          ×
        </button>
      </div>

      <div className="ml-drawer-scope">
        <span><strong>비교:</strong> {context.compareLabel}</span>
        <span><strong>필터:</strong> {context.filterSummary}</span>
      </div>

      <div className="ml-drawer-body">
        {!messages.length ? (
          <div className="ml-drawer-welcome">
            <p>현재 보고 계신 조회기간·비교기간·분류·지표 조건을 그대로 인계해 답변합니다.</p>
            <div className="ml-drawer-prompts">
              {QUICK_QUESTIONS.map(q => (
                <button key={q} type="button" onClick={() => handleSend(q)}>
                  <span>{q}</span>
                  <span aria-hidden="true">↗</span>
                </button>
              ))}
            </div>
          </div>
        ) : (
          <div className="ml-drawer-messages">
            {messages.map((msg, idx) =>
              msg.role === 'user' ? (
                <div key={idx} className="ml-chat-user-bubble">
                  <p>{msg.content}</p>
                </div>
              ) : (
                <article key={idx} className="ml-chat-ai-block">
                  <h3>{msg.title}</h3>
                  <div className="ml-chat-section">
                    <span className="ml-chat-sec-tag evidence">근거 수치</span>
                    <ul>
                      {msg.evidence.map((line, i) => <li key={i}>{line}</li>)}
                    </ul>
                  </div>
                  <div className="ml-chat-section">
                    <span className="ml-chat-sec-tag ops">운영 이력</span>
                    <ul>
                      {msg.operations.map((line, i) => <li key={i}>{line}</li>)}
                    </ul>
                  </div>
                  <div className="ml-chat-section">
                    <span className="ml-chat-sec-tag hypo">확인이 필요한 가설</span>
                    <ul>
                      {msg.hypotheses.map((line, i) => <li key={i}>{line}</li>)}
                    </ul>
                  </div>
                </article>
              )
            )}
            <div ref={endRef} />
          </div>
        )}
      </div>

      <form
        className="ml-drawer-composer"
        onSubmit={e => {
          e.preventDefault();
          handleSend();
        }}
      >
        <input
          type="text"
          value={input}
          onChange={e => setInput(e.target.value)}
          placeholder="현재 조회 조건 기준으로 질문해 보세요..."
        />
        <button type="submit" disabled={!input.trim()} aria-label="전송">
          <span className="material-symbols-outlined" aria-hidden="true">arrow_upward</span>
        </button>
      </form>
    </aside>
  );
}
