export default function AiInsightCard({
  title = 'AI 성과 분석',
  badge = 'AI INSIGHT',
  evidence = [],
  operations = [],
  checks = [],
  summaryText = '',
  onAskAi,
}) {
  const isTextOnly = Boolean(summaryText) && !evidence.length && !operations.length && !checks.length;

  return (
    <section className="ml-panel ml-ai-panel">
      <div className="ml-panel-head">
        <div className="ml-ai-head-title">
          <span className="ml-ai-badge">
            <span className="material-symbols-outlined" aria-hidden="true">auto_awesome</span>
            {badge}
          </span>
          <h2>{title}</h2>
        </div>
        {onAskAi && (
          <button type="button" className="ml-btn-ai-inline" onClick={onAskAi}>
            <span className="material-symbols-outlined" aria-hidden="true">chat_spark</span>
            이 분석으로 AI 챗 이어서 묻기
          </button>
        )}
      </div>

      {isTextOnly ? (
        <div className="ml-ai-text-body">
          <p>{summaryText}</p>
        </div>
      ) : (
        <div className="ml-ai-columns">
          <div className="ml-ai-col">
            <h3>
              <span className="material-symbols-outlined" aria-hidden="true">analytics</span>
              근거 수치
            </h3>
            <ul>
              {evidence.map((item, idx) => (
                <li key={idx}>{item}</li>
              ))}
            </ul>
          </div>

          <div className="ml-ai-col">
            <h3>
              <span className="material-symbols-outlined" aria-hidden="true">history</span>
              운영 이력
            </h3>
            <ul>
              {operations.map((item, idx) => (
                <li key={idx}>{item}</li>
              ))}
            </ul>
          </div>

          <div className="ml-ai-col">
            <h3>
              <span className="material-symbols-outlined" aria-hidden="true">fact_check</span>
              확인 사항
            </h3>
            <ul>
              {checks.map((item, idx) => (
                <li key={idx}>{item}</li>
              ))}
            </ul>
          </div>
        </div>
      )}
    </section>
  );
}
