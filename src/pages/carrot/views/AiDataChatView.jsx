import { useEffect, useRef, useState } from 'react';
import {
  QUICK_QUESTIONS,
  INITIAL_WORKBOOK_SHEETS,
  generateAiChatAnswer,
} from '../data/chatData';
import { downloadTableExcel } from '../utils/exportExcel';

function parseCsvText(text) {
  const lines = text
    .replace(/^\uFEFF/, '')
    .split(/\r?\n/)
    .map(l => l.trim())
    .filter(Boolean);
  if (lines.length < 2) return null;
  const parseLine = line =>
    line.split(',').map(cell => {
      const cleaned = cell.replace(/^"|"$/g, '').trim();
      const num = Number(cleaned.replace(/,/g, ''));
      return cleaned !== '' && !Number.isNaN(num) ? num : cleaned;
    });
  const columns = parseLine(lines[0]).map(String);
  const rows = lines.slice(1).map(parseLine);
  return { columns, rows };
}

export default function AiDataChatView({
  conversations,
  onAddConversation,
  onAppendMessage,
  context,
  onNotify,
}) {
  const [activeConvId, setActiveConvId] = useState(null);
  const [input, setInput] = useState('');
  const [sheets, setSheets] = useState(INITIAL_WORKBOOK_SHEETS);
  const [activeSheetId, setActiveSheetId] = useState(INITIAL_WORKBOOK_SHEETS[0].id);
  const [excelOpen, setExcelOpen] = useState(true);
  const [editingCell, setEditingCell] = useState(null);
  const [editValue, setEditValue] = useState('');
  const [editedCount, setEditedCount] = useState(0);
  const fileInputRef = useRef(null);
  const endRef = useRef(null);

  const activeConv = activeConvId ? conversations.find(c => c.id === activeConvId) || null : null;
  const activeSheet = sheets.find(s => s.id === activeSheetId) || sheets[0];

  useEffect(() => {
    if (activeConv?.messages?.length) {
      endRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    }
  }, [activeConv?.messages?.length, activeConvId]);

  const handleSend = questionText => {
    const text = (questionText ?? input).trim();
    if (!text) return;
    const answer = generateAiChatAnswer(text, {
      ...context,
      linkedSheet: activeSheet,
    });
    const userMsg = { role: 'user', content: text };
    const aiMsg = { role: 'assistant', ...answer };

    if (!activeConv) {
      const newId = `conv-${Date.now()}`;
      onAddConversation({
        id: newId,
        title: text.slice(0, 34) + (text.length > 34 ? '…' : ''),
        date: '방금 전',
        scope: `${context.periodLabel} · 연동 시트: ${activeSheet.name}`,
        messages: [userMsg, aiMsg],
      });
      setActiveConvId(newId);
    } else {
      onAppendMessage(activeConv.id, [userMsg, aiMsg]);
    }
    setInput('');
  };

  const handleUploadFile = event => {
    const file = event.target.files?.[0];
    if (!file) return;
    const ext = file.name.split('.').pop()?.toLowerCase();

    if (ext === 'csv') {
      const reader = new FileReader();
      reader.onload = () => {
        const parsed = parseCsvText(String(reader.result || ''));
        if (!parsed) {
          onNotify?.('CSV 형식을 읽을 수 없습니다. 헤더와 1행 이상의 데이터가 필요합니다.');
          return;
        }
        const newSheet = {
          id: `upload-${Date.now()}`,
          name: file.name.replace(/\.csv$/i, ''),
          updatedAt: '방금 업로드됨',
          columns: parsed.columns,
          rows: parsed.rows,
        };
        setSheets(prev => [newSheet, ...prev]);
        setActiveSheetId(newSheet.id);
        setExcelOpen(true);
        onNotify?.(`'${file.name}' 파일을 AI 데이터 챗 워크북에 연동했습니다.`);
      };
      reader.readAsText(file, 'utf-8');
    } else {
      // 데모 환경에서 .xlsx 선택 시 시뮬레이션 시트로 연동
      const newSheet = {
        id: `upload-${Date.now()}`,
        name: file.name.replace(/\.(xlsx|xls)$/i, ''),
        updatedAt: '방금 업로드됨 (샘플 파싱)',
        columns: ['캠페인', '매체', '계획예산(만원)', '집행비(만원)', '가입건수', 'ROAS(%)'],
        rows: [
          ['퍼마일_12월_연말프로모션', '네이버파워링크', 4200, 3980, 1120, 912.4],
          ['퍼마일_안전운전_릴스_V2', 'META', 3100, 2940, 680, 745.0],
          ['해외여행_겨울성수기_SA', '네이버파워링크', 2400, 2280, 3150, 690.5],
          ['시그니처여성3.0_트루뷰', '유튜브', 3600, 3420, 640, 804.2],
        ],
      };
      setSheets(prev => [newSheet, ...prev]);
      setActiveSheetId(newSheet.id);
      setExcelOpen(true);
      onNotify?.(`'${file.name}' 엑셀 워크북을 연동했습니다. 셀 편집 및 AI 질의가 가능합니다.`);
    }
    event.target.value = '';
  };

  const commitCellEdit = (rowIdx, colIdx) => {
    const trimmed = editValue.trim();
    const numeric = Number(trimmed.replace(/,/g, ''));
    const nextVal = trimmed !== '' && !Number.isNaN(numeric) ? numeric : trimmed;

    setSheets(prev =>
      prev.map(sheet => {
        if (sheet.id !== activeSheet.id) return sheet;
        const nextRows = sheet.rows.map((r, rI) =>
          rI === rowIdx ? r.map((c, cI) => (cI === colIdx ? nextVal : c)) : r
        );
        return { ...sheet, rows: nextRows, updatedAt: '방금 수정됨' };
      })
    );
    setEditingCell(null);
    setEditedCount(c => c + 1);
  };

  const handleExportSheet = () => {
    downloadTableExcel({
      filename: `carrot_workbook_${activeSheet.name}`,
      title: `AI 데이터 챗 연동 시트 - ${activeSheet.name}`,
      periodLabel: context.periodLabel,
      compareLabel: context.compareLabel,
      filterSummary: context.filterSummary,
      headers: activeSheet.columns,
      rows: activeSheet.rows,
    });
    onNotify?.(`'${activeSheet.name}' 시트를 엑셀(CSV)로 다운로드했습니다.`);
  };

  return (
    <section className={`cr-chat-workspace${excelOpen ? ' has-excel' : ''}`} aria-label="AI 데이터 챗 및 엑셀 데이터 연동">
      {/* 좌측: AI 데이터 챗 대화 본문 */}
      <div className="cr-chat-main">
        <div className="cr-chat-scope-bar">
          <div className="cr-chat-scope-left">
            <span className="material-symbols-outlined" aria-hidden="true">tune</span>
            <span>
              <strong>인계 조건:</strong> {context.periodLabel} · 연동 시트: <b>{activeSheet.name}</b>
            </span>
          </div>
          <div className="cr-chat-scope-actions">
            {activeConv && (
              <button
                type="button"
                className="cr-btn-ghost compact"
                onClick={() => setActiveConvId(null)}
              >
                <span className="material-symbols-outlined" aria-hidden="true">add</span>
                새 대화
              </button>
            )}
            <button
              type="button"
              className={`cr-btn-ghost compact${excelOpen ? ' active' : ''}`}
              onClick={() => setExcelOpen(v => !v)}
            >
              <span className="material-symbols-outlined" aria-hidden="true">table_view</span>
              {excelOpen ? '엑셀 패널 숨기기' : '엑셀 시트 열기'}
            </button>
          </div>
        </div>

        <div className="cr-chat-feed">
          {!activeConv ? (
            <div className="cr-chat-welcome">
              <div className="cr-chat-logo-pill">
                <strong>Hanwha × Carrot</strong>
                <span>AI DATA CHAT & EXCEL</span>
              </div>
              <h2>데이터와 엑셀 시트로 무엇을 분석할까요?</h2>
              <p>
                현재 조회기간·필터 조건과 우측 <strong>연동 엑셀 시트</strong>를 함께 읽어
                <strong> 근거 수치</strong>, <strong>운영 이력</strong>, <strong>확인이 필요한 가설</strong>을 구조화해 답변합니다.
              </p>
              <div className="cr-chat-quick-grid">
                {QUICK_QUESTIONS.map((q, idx) => (
                  <button key={q} type="button" onClick={() => handleSend(q)}>
                    <span className="material-symbols-outlined" aria-hidden="true">
                      {['shield', 'perm_media', 'table_chart', 'troubleshoot'][idx]}
                    </span>
                    <strong>{q}</strong>
                    <small>바로 질문하기 ↗</small>
                  </button>
                ))}
              </div>
            </div>
          ) : (
            <div className="cr-chat-messages">
              <div className="cr-chat-conv-banner">
                <strong>{activeConv.title}</strong>
                <span>{activeConv.scope} · {activeConv.date}</span>
              </div>

              {activeConv.messages.map((msg, idx) =>
                msg.role === 'user' ? (
                  <div key={idx} className="cr-chat-user-bubble">
                    <p>{msg.content}</p>
                  </div>
                ) : (
                  <article key={idx} className="cr-chat-ai-card">
                    <div className="cr-chat-ai-author">
                      <span className="material-symbols-outlined" aria-hidden="true">auto_awesome</span>
                      <strong>한화손보 캐롯 AI 데이터 챗</strong>
                    </div>
                    <h3>{msg.title}</h3>

                    <div className="cr-chat-3col">
                      <div className="cr-chat-section">
                        <span className="cr-chat-sec-tag evidence">근거 수치</span>
                        <ul>
                          {msg.evidence?.map((line, i) => <li key={i}>{line}</li>)}
                        </ul>
                      </div>
                      <div className="cr-chat-section">
                        <span className="cr-chat-sec-tag ops">운영 이력</span>
                        <ul>
                          {msg.operations?.map((line, i) => <li key={i}>{line}</li>)}
                        </ul>
                      </div>
                      <div className="cr-chat-section">
                        <span className="cr-chat-sec-tag hypo">확인이 필요한 가설</span>
                        <ul>
                          {msg.hypotheses?.map((line, i) => <li key={i}>{line}</li>)}
                        </ul>
                      </div>
                    </div>

                    {msg.table && (
                      <div className="cr-table-scroll cr-chat-table-wrap">
                        <table className="cr-table cr-compact-table">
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
          className="cr-chat-composer"
          onSubmit={e => {
            e.preventDefault();
            handleSend();
          }}
        >
          <textarea
            rows={2}
            value={input}
            onChange={e => setInput(e.target.value)}
            placeholder="한화손해보험 캐롯 성과 데이터나 연동된 엑셀 시트에 대해 질문해 보세요..."
            onKeyDown={e => {
              if (e.key === 'Enter' && !e.shiftKey && !e.nativeEvent.isComposing) {
                e.preventDefault();
                handleSend();
              }
            }}
          />
          <div className="cr-chat-composer-foot">
            <span>Enter 전송 · Shift + Enter 줄바꿈 · 연동 시트({activeSheet.name}) 자동 참조</span>
            <button type="submit" disabled={!input.trim()} aria-label="질문 전송">
              <span className="material-symbols-outlined" aria-hidden="true">arrow_upward</span>
            </button>
          </div>
        </form>
      </div>

      {/* 우측: 엑셀 데이터 연동 워크북 패널 */}
      {excelOpen && (
        <aside className="cr-excel-panel" aria-label="연동 엑셀 워크북">
          <div className="cr-excel-head">
            <div>
              <span className="cr-excel-eyebrow">EXCEL WORKBOOK SYNC</span>
              <h3>연동 엑셀 데이터</h3>
              <small>셀을 클릭해 예산·수치를 수정하고 AI에게 바로 시뮬레이션을 질문할 수 있습니다.</small>
            </div>
            <div className="cr-excel-actions">
              <input
                ref={fileInputRef}
                type="file"
                accept=".csv,.xlsx,.xls"
                hidden
                onChange={handleUploadFile}
              />
              <button
                type="button"
                className="cr-btn-ghost compact"
                onClick={() => fileInputRef.current?.click()}
              >
                <span className="material-symbols-outlined" aria-hidden="true">upload_file</span>
                엑셀 업로드
              </button>
              <button type="button" className="cr-btn-export compact" onClick={handleExportSheet}>
                <span className="material-symbols-outlined" aria-hidden="true">download</span>
                내보내기
              </button>
            </div>
          </div>

          <div className="cr-excel-tabs" role="tablist" aria-label="엑셀 시트 탭">
            {sheets.map(s => (
              <button
                key={s.id}
                type="button"
                role="tab"
                aria-selected={activeSheet.id === s.id}
                className={activeSheet.id === s.id ? 'active' : ''}
                onClick={() => {
                  setActiveSheetId(s.id);
                  setEditingCell(null);
                }}
              >
                <span className="material-symbols-outlined" aria-hidden="true">description</span>
                {s.name}
              </button>
            ))}
          </div>

          <div className="cr-excel-meta">
            <span>최근 동기화: {activeSheet.updatedAt}</span>
            <span>{activeSheet.rows.length}행 × {activeSheet.columns.length}열 {editedCount > 0 ? `· 수정 ${editedCount}건` : ''}</span>
          </div>

          <div className="cr-excel-grid-wrap">
            <table className="cr-excel-table">
              <thead>
                <tr>
                  <th className="cr-excel-rownum">#</th>
                  {activeSheet.columns.map((col, idx) => (
                    <th key={idx}>{col}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {activeSheet.rows.map((row, rIdx) => (
                  <tr key={rIdx}>
                    <td className="cr-excel-rownum">{rIdx + 1}</td>
                    {row.map((cell, cIdx) => {
                      const isEditing = editingCell?.r === rIdx && editingCell?.c === cIdx;
                      return (
                        <td
                          key={cIdx}
                          className={cIdx === 0 ? 'is-label' : 'is-num'}
                          onClick={() => {
                            if (cIdx === 0) return;
                            setEditingCell({ r: rIdx, c: cIdx });
                            setEditValue(String(cell));
                          }}
                          title={cIdx === 0 ? String(cell) : '클릭하여 수치 편집'}
                        >
                          {isEditing ? (
                            <input
                              type="text"
                              className="cr-excel-cell-input"
                              value={editValue}
                              autoFocus
                              onChange={e => setEditValue(e.target.value)}
                              onBlur={() => commitCellEdit(rIdx, cIdx)}
                              onKeyDown={e => {
                                if (e.key === 'Enter') commitCellEdit(rIdx, cIdx);
                                if (e.key === 'Escape') setEditingCell(null);
                              }}
                            />
                          ) : typeof cell === 'number' ? (
                            cell.toLocaleString('ko-KR')
                          ) : (
                            cell
                          )}
                        </td>
                      );
                    })}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="cr-excel-foot">
            <button
              type="button"
              className="cr-btn-ai full"
              onClick={() =>
                handleSend(`연동된 엑셀 시트(${activeSheet.name}) 기준으로 효율 상위·하위 항목과 예산 재배분 시뮬레이션을 제안해줘`)
              }
            >
              <span className="material-symbols-outlined" aria-hidden="true">auto_awesome</span>
              현재 엑셀 시트 기준으로 AI 분석 요청
            </button>
          </div>
        </aside>
      )}
    </section>
  );
}
