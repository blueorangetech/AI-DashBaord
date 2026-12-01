import { useEffect, useRef, useState } from 'react';
import { QUICK_QUESTIONS, generateAiChatAnswer } from '../data/chatData';

export default function AiDataChatView({
  conversations,
  onAddConversation,
  onAppendMessage,
  context,
}) {
  const [selectedId, setSelectedId] = useState(conversations[0]?.id || 'new');
  const [input, setInput] = useState('');
  const endRef = useRef(null);

  const activeConv = conversations.find(c => c.id === selectedId) || null;

  useEffect(() => {
    if (activeConv?.messages?.length) {
      endRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    }
  }, [activeConv?.messages?.length, selectedId]);

  const handleSend = questionText => {
    const text = (questionText ?? input).trim();
    if (!text) return;
    const answer = generateAiChatAnswer(text, context);
    const userMsg = { role: 'user', content: text };
    const aiMsg = { role: 'assistant', ...answer };

    if (!activeConv) {
      const newId = `conv-${Date.now()}`;
      onAddConversation({
        id: newId,
        title: text.slice(0, 34) + (text.length > 34 ? '…' : ''),
        date: '방금 전',
        scope: `${context.periodLabel} · ${context.compareLabel} · ${context.filterSummary}`,
        messages: [userMsg, aiMsg],
      });
      setSelectedId(newId);
    } else {
      onAppendMessage(activeConv.id, [userMsg, aiMsg]);
    }
    setInput('');
  };

  return (
    <section className="ml-chat-layout" aria-label="AI 데이터 챗">
      {/* 좌측: 지난 대화 목록 */}
      <aside className="ml-chat-history" aria-label="지난 대화 목록">
        <div className="ml-chat-history-head">
          <div>
            <h2>지난 대화 목록</h2>
            <small>총 {conversations.length}건 저장됨</small>
          </div>
          <button
            type="button"
            className="ml-btn-new-chat"
            onClick={() => setSelectedId('new')}
          >
            <span className="material-symbols-outlined" aria-hidden="true">add</span>
            새 질문
          </button>
        </div>

        <ul className="ml-chat-history-list">
          {conversations.map(conv => (
            <li key={conv.id}>
              <button
                type="button"
                className={selectedId === conv.id ? 'active' : ''}
                onClick={() => setSelectedId(conv.id)}
              >
                <strong>{conv.title}</strong>
                <span className="ml-chat-hist-scope">{conv.scope}</span>
                <small>{conv.date}</small>
              </button>
            </li>
          ))}
        </ul>
      </aside>

      {/* 우측: 대화 본문 및 입력 */}
      <div className="ml-chat-main">
        <div className="ml-chat-scope-bar">
          <span className="material-symbols-outlined" aria-hidden="true">tune</span>
          <span>
            <strong>현재 인계 조건:</strong> {context.periodLabel} · 비교 {context.compareLabel} · {context.filterSummary}
          </span>
        </div>

        <div className="ml-chat-feed">
          {!activeConv ? (
            <div className="ml-chat-welcome">
              <div className="ml-chat-logo-pill">
                <strong>Maeil × SELEX</strong>
                <span>AI DATA CHAT</span>
              </div>
              <h2>무엇을 분석해 드릴까요?</h2>
              <p>
                현재 대시보드에 설정된 조회기간·비교기간·필터 조건을 인계하여
                <strong> 근거 수치</strong>, <strong>운영 이력</strong>, <strong>확인이 필요한 가설</strong>을 구분해 답변합니다.
              </p>
              <div className="ml-chat-quick-grid">
                {QUICK_QUESTIONS.map((q, idx) => (
                  <button key={q} type="button" onClick={() => handleSend(q)}>
                    <span className="material-symbols-outlined" aria-hidden="true">
                      {['workspace_premium', 'storefront', 'perm_media', 'monitoring'][idx]}
                    </span>
                    <strong>{q}</strong>
                    <small>바로 질문하기 ↗</small>
                  </button>
                ))}
              </div>
            </div>
          ) : (
            <div className="ml-chat-messages">
              <div className="ml-chat-conv-banner">
                <strong>{activeConv.title}</strong>
                <span>{activeConv.scope} · {activeConv.date}</span>
              </div>

              {activeConv.messages.map((msg, idx) =>
                msg.role === 'user' ? (
                  <div key={idx} className="ml-chat-user-bubble">
                    <p>{msg.content}</p>
                  </div>
                ) : (
                  <article key={idx} className="ml-chat-ai-card">
                    <div className="ml-chat-ai-author">
                      <span className="material-symbols-outlined" aria-hidden="true">auto_awesome</span>
                      <strong>매일유업 AI 데이터 챗</strong>
                    </div>
                    <h3>{msg.title}</h3>

                    <div className="ml-chat-3col">
                      <div className="ml-chat-section">
                        <span className="ml-chat-sec-tag evidence">근거 수치</span>
                        <ul>
                          {msg.evidence?.map((line, i) => <li key={i}>{line}</li>)}
                        </ul>
                      </div>
                      <div className="ml-chat-section">
                        <span className="ml-chat-sec-tag ops">운영 이력</span>
                        <ul>
                          {msg.operations?.map((line, i) => <li key={i}>{line}</li>)}
                        </ul>
                      </div>
                      <div className="ml-chat-section">
                        <span className="ml-chat-sec-tag hypo">확인이 필요한 가설</span>
                        <ul>
                          {msg.hypotheses?.map((line, i) => <li key={i}>{line}</li>)}
                        </ul>
                      </div>
                    </div>

                    {msg.table && (
                      <div className="ml-table-scroll ml-chat-table-wrap">
                        <table className="ml-table ml-compact-table">
                          <thead>
                            <tr>
                              {msg.table.headers.map((h, i) => <th key={i}>{h}</th>)}
                            </tr>
                          </thead>
                          <tbody>
                            {msg.table.rows.map((r, i) => (
                              <tr key={i}>
                                {r.map((cell, j) => <td key={j}>{cell}</td>)}
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    )}
                  </article>
                )
              )}
              <div ref={endRef} />
            </div>
          )}
        </div>

        <form
          className="ml-chat-composer"
          onSubmit={e => {
            e.preventDefault();
            handleSend();
          }}
        >
          <textarea
            rows={2}
            value={input}
            onChange={e => setInput(e.target.value)}
            placeholder="매일유업·셀렉스 광고 성과나 실매출 데이터에 대해 질문해 보세요..."
            onKeyDown={e => {
              if (e.key === 'Enter' && !e.shiftKey && !e.nativeEvent.isComposing) {
                e.preventDefault();
                handleSend();
              }
            }}
          />
          <div className="ml-chat-composer-foot">
            <span>Enter 전송 · Shift + Enter 줄바꿈 · 현재 필터·기간 조건 자동 인계</span>
            <button type="submit" disabled={!input.trim()} aria-label="질문 전송">
              <span className="material-symbols-outlined" aria-hidden="true">arrow_upward</span>
            </button>
          </div>
        </form>
      </div>
    </section>
  );
}
