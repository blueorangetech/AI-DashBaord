export default function ComingSoonView({ menuItem, onGoReport }) {
  return (
    <section className="ml-panel ml-coming-soon">
      <div className="ml-coming-icon">
        <span className="material-symbols-outlined" aria-hidden="true">{menuItem.icon || 'construction'}</span>
      </div>
      <span className="ml-coming-badge">{menuItem.sectionLabel} · 2차 구현 예정</span>
      <h2>{menuItem.label}</h2>
      <p>{menuItem.desc}</p>
      <div className="ml-coming-meta">
        <span>현재 제안용 1차 데모는 <strong>통합 리포트</strong> 영역(광고 성과 분석 6종 · 실 매출 분석 2종 · AI 데이터 챗)으로 구성되어 있습니다.</span>
      </div>
      <button type="button" className="ml-btn-primary" onClick={onGoReport}>
        <span className="material-symbols-outlined" aria-hidden="true">hub</span>
        통합 광고 성과로 돌아가기
      </button>
    </section>
  );
}
