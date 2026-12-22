/** 지도의 "내 위치" 표시: 센터 점(파랑·초록·청록·보라)과 구분되는 빨간 점 + 이름표. 웹과 앱이 같이 씁니다. */
/** 센터 점과 같은 크기 (지름 16 + 흰 테두리 2×2) */
export const ME_SIZE = 20;
export const ME_HTML =
  `<div style="position:relative;width:${ME_SIZE}px;height:${ME_SIZE}px;pointer-events:none">` +
  `<div style="box-sizing:border-box;width:${ME_SIZE}px;height:${ME_SIZE}px;border-radius:50%;background:#e5252a;border:2px solid #fff;box-shadow:0 1px 4px rgba(0,0,0,.45)"></div>` +
  `<div style="position:absolute;top:${ME_SIZE + 3}px;left:50%;transform:translateX(-50%);white-space:nowrap;background:#e5252a;color:#fff;font:700 11px/1 -apple-system,'Apple SD Gothic Neo',sans-serif;padding:4px 7px;border-radius:10px;box-shadow:0 1px 4px rgba(0,0,0,.35)">내 위치</div>` +
  `</div>`;
