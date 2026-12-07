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
    <aside className="cr-drawer" aria-label="공통 AI 데이터 챗">
      <div className="cr-drawer-head">
        <div>
          <span className="cr-drawer-eyebrow">HANWHA × CARROT AI COPILOT</span>
          <h2>공통 AI 데이터 챗</h2>
          <p>{context.activeMenuLabel} · {context.periodLabel}</p>
        </div>
        <button type="button" className="cr-drawer-close" onClick={onClose} aria-label="AI 챗 닫기">
          ×
        </button>
      </div>

      <div className="cr-drawer-scope">
        <span><strong>비교:</strong> {context.compareLabel}</span>
        <span><strong>필터:</strong> {context.filterSummary}</span>
      </div>

      <div className="cr-drawer-body">
        {!messages.length ? (
          <div className="cr-drawer-welcome">
            <p>현재 보고 계신 조회기간·비교기간·분류·지표 조건을 그대로 인계해 답변합니다.</p>
            <div className="cr-drawer-prompts">
              {QUICK_QUESTIONS.map(q => (
                <button key={q} type="button" onClick={() => handleSend(q)}>
                  <span>{q}</span>
                  <span aria-hidden="true">↗</span>
                </button>
              ))}
            </div>
          </div>
        ) : (
          <div className="cr-drawer-messages">
            {messages.map((msg, idx) =>
              msg.role === 'user' ? (
                <div key={idx} className="cr-chat-user-bubble">
                  <p>{msg.content}</p>
                </div>
              ) : (
                <article key={idx} className="cr-chat-ai-block">
                  <h3>{msg.title}</h3>
                  <div className="cr-chat-section">
                    <span className="cr-chat-sec-tag evidence">근거 수치</span>
                    <ul>
                      {msg.evidence.map((line, i) => <li key={i}>{line}</li>)}
                    </ul>
                  </div>
                  <div className="cr-chat-section">
                    <span className="cr-chat-sec-tag ops">운영 이력</span>
                    <ul>
                      {msg.operations.map((line, i) => <li key={i}>{line}</li>)}
                    </ul>
                  </div>
                  <div className="cr-chat-section">
                    <span className="cr-chat-sec-tag hypo">확인이 필요한 가설</span>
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
        className="cr-drawer-composer"
        onSubmit={e => {
          e.preventDefault();
          handleSend();
        }}
      >
        <input
          type="text"
          value={input}
          onChange={e => setInput(e.target.value)}
          placeholder="현재 조회 조건으로 궁금한 점을 입력하세요..."
        />
        <button type="submit" disabled={!input.trim()} aria-label="질문 전송">
          <span className="material-symbols-outlined" aria-hidden="true">arrow_upward</span>
        </button>
      </form>
    </aside>
  );
}
