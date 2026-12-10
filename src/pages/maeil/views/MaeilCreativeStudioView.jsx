import { useEffect, useState } from 'react';
import ImageComposeView from '../../../features/creative-studio/ImageComposeView';
import ImageExpandView from '../../../features/creative-studio/ImageExpandView';
import ImageVariationView from '../../../features/creative-studio/ImageVariationView';
import BackgroundRemovalView from '../../../features/creative-studio/BackgroundRemovalView';
import RestyleView from '../../../features/creative-studio/RestyleView';
import MultipleAngleView from '../../../features/creative-studio/MultipleAngleView';
import ImageUploadPreview from '../../../shared/ui/ImageUploadPreview';
import '../../../features/creative-studio/CreativeStudioView.css';

// ============================================================================
// [미구현 백엔드 명시]
// - '이미지로 영상 제작(Image-to-Video)' 탭은 UI 프로토타입만 구현되어 있으며,
//   GEO 백엔드 영상 생성 API(예: POST /api/ai/video/image-to-video)는 아직 구현되지 않았습니다.
// - 추후 백엔드 API 구축 시 handleGenerateVideo 내부를 실제 API 호출로 교체해 주세요.
// ============================================================================

const VIDEO_MOTION_PRESETS = [
  {
    id: 'pour-splash',
    label: '붓기 · 스플래시 모션',
    icon: 'water_drop',
    desc: '우유·두유·단백질 음료가 컵에 부드럽게 부어지는 식감 강조 연출',
    prompt: '신선한 우유와 음료가 유리잔에 부드럽게 부어지며 미세한 물방울이 튀는 슬로우모션 광고 연출, 상품 라벨 선명 유지',
  },
  {
    id: 'turntable-360',
    label: '제품 360° 턴테이블',
    icon: '360',
    desc: '상품 패키지가 천천히 회전하며 질감과 주요 영양 정보를 강조',
    prompt: '스튜디오 자연광 아래 매일유업·셀렉스 상품 패키지가 천천히 회전하며 입체감과 프리미엄 질감을 보여주는 클로즈업 샷',
  },
  {
    id: 'zoom-hero',
    label: '시네마틱 줌인 · 라이팅',
    icon: 'zoom_in',
    desc: '아침 식탁·홈카페 배경에서 상품으로 부드럽게 포커스 이동',
    prompt: '따뜻한 아침 햇살이 비치는 식탁 연출컷에서 중앙 상품으로 부드럽게 줌인하며 은은한 스팀·광택 효과가 흐르는 영상',
  },
  {
    id: 'reels-dynamic',
    label: 'SNS 릴스 · 숏폼 컷',
    icon: 'movie_filter',
    desc: '첫 2초 주목도를 높이는 경쾌한 카메라 패닝 및 리듬 컷 연출',
    prompt: '인스타그램 릴스·유튜브 쇼츠 최적화 경쾌한 카메라 패닝, 상품 핵심 카피가 자연스럽게 부각되는 숏폼 광고 모션',
  },
];

const VIDEO_RATIOS = [
  { id: '9:16', label: '9:16 세로형', sub: '릴스 · 쇼츠 · 틱톡' },
  { id: '1:1', label: '1:1 정사각형', sub: '피드 · 카탈로그' },
  { id: '16:9', label: '16:9 가로형', sub: '유튜브 · 브랜드검색' },
];

const VIDEO_DURATIONS = ['5초', '10초'];

const SAMPLE_VIDEO_SEEDS = [
  {
    id: 'seed-selex',
    label: '셀렉스 프로핏',
    image: '/images/maeil/creatives/cr02-selex-profit.jpg',
    defaultPrompt: '운동 직후 시원하게 즐기는 셀렉스 프로핏 패키지에 미세한 물방울이 맺히며 역동적으로 줌인되는 숏폼 영상',
  },
  {
    id: 'seed-oat',
    label: '어메이징 오트',
    image: '/images/maeil/creatives/cr09-amazing-oat.jpg',
    defaultPrompt: '홈카페 유리잔에 어메이징 오트와 에스프레소가 층을 이루며 부드럽게 섞이는 감성 라떼 모션 연출',
  },
  {
    id: 'seed-sangha',
    label: '상하목장 유기농',
    image: '/images/maeil/creatives/cr03-sangha-organic.jpg',
    defaultPrompt: '초록 목장 자연광 배경 위로 상하목장 유기농 우유 패키지가 부드럽게 포커스 인 되는 프리미엄 브랜드 컷',
  },
];

/**
 * [UI 전용 컴포넌트 - 백엔드 미구현]
 * 이미지로 영상 제작(Image-to-Video) 탭 UI.
 * 실제 영상 생성 백엔드 API가 아직 구축되지 않아 클라이언트 UI 레이아웃 및 입력 검증만 제공합니다.
 */
function ImageToVideoUiTab() {
  const [sourceFile, setSourceFile] = useState(null);
  const [previewUrl, setPreviewUrl] = useState('');
  const [selectedSeedId, setSelectedSeedId] = useState(null);
  const [motionId, setMotionId] = useState('pour-splash');
  const [aspectRatio, setAspectRatio] = useState('9:16');
  const [duration, setDuration] = useState('5초');
  const [prompt, setPrompt] = useState(VIDEO_MOTION_PRESETS[0].prompt);
  const [error, setError] = useState('');
  const [submittedJob, setSubmittedJob] = useState(null);

  useEffect(() => {
    return () => {
      if (previewUrl && previewUrl.startsWith('blob:')) {
        URL.revokeObjectURL(previewUrl);
      }
    };
  }, [previewUrl]);

  const handleSelectFile = file => {
    if (!file || !file.type.startsWith('image/')) {
      setError('JPG, PNG, WebP 이미지 파일만 업로드할 수 있습니다.');
      return;
    }
    if (previewUrl && previewUrl.startsWith('blob:')) {
      URL.revokeObjectURL(previewUrl);
    }
    setSourceFile(file);
    setSelectedSeedId(null);
    setPreviewUrl(URL.createObjectURL(file));
    setError('');
    setSubmittedJob(null);
  };

  const handleSelectSeed = seed => {
    if (previewUrl && previewUrl.startsWith('blob:')) {
      URL.revokeObjectURL(previewUrl);
    }
    setSourceFile(null);
    setSelectedSeedId(seed.id);
    setPreviewUrl(seed.image);
    setPrompt(seed.defaultPrompt);
    setError('');
    setSubmittedJob(null);
  };

  const handleMotionChange = preset => {
    setMotionId(preset.id);
    setPrompt(preset.prompt);
  };

  // [백엔드 미구현] 실제 Image-to-Video API 연동 전 UI 상태 확인용 핸들러
  const handleGenerateVideo = () => {
    if (!previewUrl) {
      setError('영상으로 변환할 원본 이미지를 업로드하거나 하단 샘플을 선택해 주세요.');
      return;
    }
    setError('');
    const activeMotion = VIDEO_MOTION_PRESETS.find(m => m.id === motionId) || VIDEO_MOTION_PRESETS[0];
    setSubmittedJob({
      createdAt: new Date().toLocaleTimeString('ko-KR', { hour: '2-digit', minute: '2-digit', second: '2-digit' }),
      imageUrl: previewUrl,
      sourceName: sourceFile?.name || SAMPLE_VIDEO_SEEDS.find(s => s.id === selectedSeedId)?.label || '선택 이미지',
      motionLabel: activeMotion.label,
      aspectRatio,
      duration,
      prompt: prompt.trim() || activeMotion.prompt,
    });
  };

  return (
    <div className="multiple-angle-layout ml-video-studio-layout embedded">
      {/* 좌측: 이미지 업로드 및 영상 연출 옵션 패널 */}
      <section className="angle-upload-card glass-card">
        <div className="panel-header">
          <h3>이미지로 영상 제작</h3>
          <span className="ml-video-ui-badge">UI 프로토타입 · 백엔드 연동 예정</span>
        </div>

        <div className="panel-scroll-content">
          <p className="angle-description">
            상품 연출컷이나 광고 이미지를 업로드하면 숏폼·배너용 모션 영상으로 변환하는 워크플로우입니다.
          </p>

          <div className="ml-video-backend-notice" role="note">
            <span className="material-symbols-outlined" aria-hidden="true">info</span>
            <span>현재 본 탭은 <strong>UI만 선행 구현</strong>된 상태이며, 실제 영상 생성 백엔드 API는 추후 연동 예정입니다.</span>
          </div>

          <div className="ml-video-section">
            <span className="restyle-section-label">1. 원본 이미지 업로드</span>
            <ImageUploadPreview
              file={sourceFile}
              previewUrl={previewUrl}
              onFileSelect={handleSelectFile}
              onInvalidFile={setError}
            />
            <div className="ml-video-seed-row">
              <small>샘플 이미지로 빠른 UI 체험:</small>
              <div className="ml-video-seed-btns">
                {SAMPLE_VIDEO_SEEDS.map(seed => (
                  <button
                    key={seed.id}
                    type="button"
                    className={`ml-video-seed-btn${selectedSeedId === seed.id ? ' active' : ''}`}
                    onClick={() => handleSelectSeed(seed)}
                  >
                    {seed.label}
                  </button>
                ))}
              </div>
            </div>
          </div>

          <div className="ml-video-section">
            <span className="restyle-section-label">2. 모션 스타일 선택</span>
            <div className="ml-video-preset-grid">
              {VIDEO_MOTION_PRESETS.map(preset => (
                <button
                  key={preset.id}
                  type="button"
                  className={`ml-video-preset-card${motionId === preset.id ? ' active' : ''}`}
                  onClick={() => handleMotionChange(preset)}
                >
                  <div className="ml-video-preset-head">
                    <span className="material-symbols-outlined" aria-hidden="true">{preset.icon}</span>
                    <strong>{preset.label}</strong>
                  </div>
                  <p>{preset.desc}</p>
                </button>
              ))}
            </div>
          </div>

          <div className="ml-video-option-row">
            <div className="ml-video-section">
              <span className="restyle-section-label">3. 출력 비율</span>
              <div className="ml-video-chip-group">
                {VIDEO_RATIOS.map(r => (
                  <button
                    key={r.id}
                    type="button"
                    className={`ml-video-chip${aspectRatio === r.id ? ' active' : ''}`}
                    onClick={() => setAspectRatio(r.id)}
                  >
                    <strong>{r.label}</strong>
                    <small>{r.sub}</small>
                  </button>
                ))}
              </div>
            </div>

            <div className="ml-video-section">
              <span className="restyle-section-label">4. 영상 길이</span>
              <div className="ml-video-chip-group">
                {VIDEO_DURATIONS.map(d => (
                  <button
                    key={d}
                    type="button"
                    className={`ml-video-chip${duration === d ? ' active' : ''}`}
                    onClick={() => setDuration(d)}
                  >
                    <strong>{d}</strong>
                  </button>
                ))}
              </div>
            </div>
          </div>

          <div className="ml-video-section">
            <label className="restyle-section-label" htmlFor="ml-video-prompt">
              5. 모션 연출 프롬프트
            </label>
            <textarea
              id="ml-video-prompt"
              className="ml-video-textarea"
              rows={3}
              value={prompt}
              onChange={e => setPrompt(e.target.value)}
              placeholder="카메라 움직임, 제품 연출 효과, 조명 분위기를 입력하세요."
            />
          </div>

          {error && <p className="ml-video-error">{error}</p>}

          <button
            type="button"
            className="ml-btn-primary ml-video-submit-btn"
            onClick={handleGenerateVideo}
          >
            <span className="material-symbols-outlined" aria-hidden="true">videocam</span>
            영상 생성 요청 미리보기 (UI 데모)
          </button>
        </div>
      </section>

      {/* 우측: 영상 프리뷰 및 요청 스펙 확인 패널 */}
      <section className="angle-result-card glass-card ml-video-preview-card">
        <div className="panel-header">
          <h3>영상 생성 프리뷰</h3>
          <span>{aspectRatio} · {duration}</span>
        </div>

        <div className="ml-video-stage">
          {submittedJob ? (
            <div className="ml-video-result-box">
              <div
                className={`ml-video-frame ratio-${submittedJob.aspectRatio.replace(':', '-')}`}
              >
                <img src={submittedJob.imageUrl} alt={submittedJob.sourceName} className="ml-video-frame-img" />
                <div className="ml-video-frame-overlay">
                  <span className="ml-video-play-icon">
                    <span className="material-symbols-outlined" aria-hidden="true">play_arrow</span>
                  </span>
                  <strong>백엔드 영상 생성 API 연동 대기 중</strong>
                  <small>UI 프로토타입 단계 · 요청 파라미터가 정상 구성되었습니다</small>
                </div>
                <div className="ml-video-frame-bar">
                  <span>00:00 / 00:{submittedJob.duration === '10초' ? '10' : '05'}</span>
                  <span>{submittedJob.aspectRatio} · {submittedJob.motionLabel}</span>
                </div>
              </div>

              <div className="ml-video-spec-summary">
                <h4>요청 페이로드 미리보기 (추후 API 연동 스펙)</h4>
                <dl>
                  <div><dt>원본 에셋</dt><dd>{submittedJob.sourceName}</dd></div>
                  <div><dt>모션 프리셋</dt><dd>{submittedJob.motionLabel}</dd></div>
                  <div><dt>비율 · 길이</dt><dd>{submittedJob.aspectRatio} / {submittedJob.duration}</dd></div>
                  <div><dt>요청 시각</dt><dd>{submittedJob.createdAt}</dd></div>
                  <div className="full"><dt>프롬프트</dt><dd>{submittedJob.prompt}</dd></div>
                </dl>
              </div>
            </div>
          ) : (
            <div className="ml-video-empty">
              <span className="material-symbols-outlined" aria-hidden="true">movie</span>
              <strong>이미지로 영상 제작 프리뷰 영역</strong>
              <p>
                좌측에서 상품 이미지와 모션 스타일·비율·길이를 선택한 뒤 버튼을 누르면<br />
                영상 결과 프레임과 API 요청 스펙 미리보기를 확인할 수 있습니다.
              </p>
            </div>
          )}
        </div>
      </section>
    </div>
  );
}

const STUDIO_TABS = [
  { id: 'compose', label: '합성이미지 생성', icon: 'photo_library' },
  { id: 'image-expand', label: '이미지 확장·비율조정', icon: 'aspect_ratio' },
  { id: 'image-variations', label: '이미지 생성·베리에이션', icon: 'resize' },
  { id: 'image-to-video', label: '이미지로 영상 제작', icon: 'videocam', uiOnly: true },
  { id: 'photoroom', label: '상품 누끼(배경제거)', icon: 'layers_clear' },
  { id: 'restyle', label: '리스타일', icon: 'brush' },
  { id: 'multiple-angles', label: '다양한 각도', icon: '360' },
];

export default function MaeilCreativeStudioView({ pageName = 'maeil', bucketName }) {
  const [activeTab, setActiveTab] = useState('compose');

  return (
    <main className="hanssem-main creative-studio-main embedded ml-studio-wrapper">
      <div className="creative-tool-tabs" role="tablist" aria-label="매일유업 AI 소재 제작 도구">
        {STUDIO_TABS.map(tab => (
          <button
            key={tab.id}
            type="button"
            role="tab"
            aria-selected={activeTab === tab.id}
            className={activeTab === tab.id ? 'active' : ''}
            onClick={() => setActiveTab(tab.id)}
          >
            <span className="material-symbols-outlined" aria-hidden="true">{tab.icon}</span>
            <span>{tab.label}</span>
            {tab.uiOnly && <em className="ml-tab-uionly-chip">UI</em>}
          </button>
        ))}
      </div>

      {activeTab === 'compose' && (
        <div className="ml-studio-guide-strip">
          <span className="material-symbols-outlined" aria-hidden="true">tips_and_updates</span>
          <span>
            <strong>상품 누끼 + 레퍼런스 연출컷 합성 팁:</strong> 1번 이미지에 매일유업·셀렉스 <strong>상품 누끼</strong>를, 2번 이미지에 원하는 <strong>배경·연출 레퍼런스</strong>를 올린 뒤 조명·그림자·배치 구도를 입력해 주세요.
          </span>
        </div>
      )}

      {/* 매체별 베리에이션 스트리밍 상태 유지를 위해 hidden 마운트 유지 */}
      <div hidden={activeTab !== 'image-variations'}>
        <ImageVariationView embedded={true} />
      </div>

      {activeTab === 'compose' && (
        <ImageComposeView embedded={true} pageName={pageName} bucketName={bucketName} />
      )}
      {activeTab === 'image-expand' && <ImageExpandView embedded={true} />}
      {activeTab === 'image-to-video' && <ImageToVideoUiTab />}
      {activeTab === 'photoroom' && <BackgroundRemovalView embedded={true} />}
      {activeTab === 'restyle' && (
        <RestyleView embedded={true} pageName={pageName} bucketName={bucketName} />
      )}
      {activeTab === 'multiple-angles' && (
        <MultipleAngleView embedded={true} pageName={pageName} bucketName={bucketName} />
      )}
    </main>
  );
}
