import { useEffect } from 'react';
import { Routes, Route, useLocation } from 'react-router-dom';
import Cookies from 'js-cookie';
import { AuthProvider } from './shared/auth/AuthContext';
import Intro from './pages/intro/index';
import Imweb from './pages/imweb/index';
import Hanssem from './pages/hanssem/rehouse/index';
import HanssemHf from './pages/hanssem/hf/index';
import Playground from './pages/playground/index';
import Atria from './pages/atria/index';
import NotFound from './pages/not-found/index';
import Samsungfire from './pages/Samsungfire';
import Heungkuk from './pages/heungkuk/index';
import Maeil from './pages/maeil/index';
import Carrot from './pages/carrot/index';

function TitleUpdater() {
  const location = useLocation();

  useEffect(() => {
    const titleMap = {
      '/': '소개',
      '/imweb': '아임웹',
      '/hanssem': '한샘',
      '/hanssem_hf': '한샘 홈퍼니싱',
      '/atria': 'Atria',
      '/playground': 'Play Ground',
      '/samsungfire': 'samsungfire',
      '/heungkuk': '흥국화재',
      '/maeil': '매일유업 통합 리포트',
      '/carrot': '한화손해보험 캐롯 통합 리포트',
    };

    const title = titleMap[location.pathname] || '페이지를 찾을 수 없습니다';
    document.title = location.pathname === '/' ? '블루오렌지 대시보드' : `${title} | 블루오렌지 대시보드`;
  }, [location]);

  return null;
}

function decodeJwt(token) {
  try {
    const base64Url = token.split('.')[1];
    const base64 = base64Url.replace(/-/g, '+').replace(/_/g, '/');
    const jsonPayload = decodeURIComponent(
      window.atob(base64)
      .split('')
      .map(c => '%' + ('00' + c.charCodeAt(0).toString(16)).slice(-2))
      .join('')
    );
    return JSON.parse(jsonPayload);
  } catch (e) {
    return null;
  }
}

function App() {
  // 동기식 토큰 인터셉트 실행: 자식 컴포넌트가 마운트(checkAuth 실행)되기 전에 즉시 쿠키에 반영합니다.
  const searchParams = new URLSearchParams(window.location.search);
  const urlToken = searchParams.get('auth_token');
  if (urlToken) {
    Cookies.set('Authorization', urlToken, { expires: 7 });
    
    // JWT 토큰 페이로드에서 사용자 이름(name)을 추출해 UserName 쿠키에 즉시 저장
    const payload = decodeJwt(urlToken);
    if (payload && payload.name) {
      Cookies.set('UserName', payload.name, { expires: 7 });
    }
    
    // URL에서 auth_token 파라미터만 제거하고 히스토리 덮어쓰기 (새로고침 시에도 유지되도록)
    searchParams.delete('auth_token');
    const newSearch = searchParams.toString();
    const newUrl = `${window.location.pathname}${newSearch ? '?' + newSearch : ''}`;
    window.history.replaceState(null, '', newUrl);
  }

  return (
    <AuthProvider>
      <TitleUpdater />
      <Routes>
        <Route path="/" element={<Intro />} />
        <Route path="/imweb" element={<Imweb />} />
        <Route path="/hanssem" element={<Hanssem />} />
        <Route path="/hanssem_hf" element={<HanssemHf />} />
        <Route path="/atria" element={<Atria />} />
        <Route path="/playground" element={<Playground />} />
        <Route path="/samsungfire" element={<Samsungfire />} />
        <Route path="/heungkuk" element={<Heungkuk />} />
        <Route path="/maeil" element={<Maeil />} />
        <Route path="/carrot" element={<Carrot />} />
        <Route path="*" element={<NotFound />} />
      </Routes>
    </AuthProvider>
  );
}

export default App;

