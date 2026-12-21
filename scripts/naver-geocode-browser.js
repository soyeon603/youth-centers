/**
 * 네이버 지도 JS API(geocoder 서브모듈)로 센터 주소를 건물 단위 좌표로 바꿉니다.
 * 네이버 콘솔에 등록된 Web 서비스 URL(http://localhost 또는 배포 주소)에서 열린 페이지의
 * 브라우저 개발자 도구 콘솔에서 실행합니다. (Client Secret 불필요, Geocoding 서비스 켜져 있어야 함)
 *
 * 사용법
 *  1) npm run data:build            → data/geocode-addresses.json 생성
 *  2) 그 파일을 웹 빌드(dist)에 복사해 페이지에서 fetch 가능하게 한 뒤 이 스크립트 실행
 *  3) 결과(window.__naverGeo)를 data/naver-geocode.json 으로 저장 → npm run data:build 다시 실행
 */
(async () => {
  const CLIENT_ID = '8q9hg4n7cv';
  if (!window.naver?.maps?.Service?.geocode) {
    await new Promise((r) => {
      const s = document.createElement('script');
      s.src = `https://oapi.map.naver.com/openapi/v3/maps.js?ncpKeyId=${CLIENT_ID}&submodules=panorama,geocoder`;
      s.onload = r;
      s.onerror = r;
      document.head.appendChild(s);
    });
  }
  const list = await (await fetch('/geocode-addresses.json')).json();
  const addresses = [...new Set(list.map((x) => x.address))];

  const geocode = (query) =>
    new Promise((resolve) => {
      const t = setTimeout(() => resolve(null), 8000);
      naver.maps.Service.geocode({ query }, (status, resp) => {
        clearTimeout(t);
        const a = status === naver.maps.Service.Status.OK ? resp?.v2?.addresses?.[0] : null;
        resolve(a ? { lat: Number(a.y), lng: Number(a.x) } : null);
      });
    });

  // 상세주소(층·호·괄호)를 떼어 가며 재시도
  const variants = (addr) => {
    const noParen = addr.replace(/\(.*?\)/g, ' ').replace(/\s+/g, ' ').trim();
    const noDetail = noParen.split(',')[0].trim();
    const m = noDetail.match(/^(.*?(?:로|길|대로)\s?\d+(?:-\d+)?)/);
    const lot = noDetail.match(/^(.*?(?:동|리|가)\s?\d+(?:-\d+)?)/);
    return [...new Set([addr, noParen, noDetail, m?.[1], lot?.[1]].filter(Boolean))];
  };

  const out = {};
  let ok = 0;
  for (const addr of addresses) {
    let hit = null;
    for (const q of variants(addr)) {
      hit = await geocode(q);
      if (hit) break;
    }
    out[addr] = hit;
    if (hit) ok++;
    window.__naverGeoProgress = `${Object.keys(out).length}/${addresses.length} (성공 ${ok})`;
  }
  window.__naverGeo = out;
  window.__naverGeoProgress = `완료 ${addresses.length}건 중 ${ok}건 성공`;
})();
