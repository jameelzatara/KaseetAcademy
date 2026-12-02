/**
 * Branded loader: the Kaseet cassette logo with its two reels spinning and a
 * yellow "tape" running underneath. Same design as the first-load screen in
 * index.html (#kaseet-boot), reused for in-app route transitions.
 */
const BASE = import.meta.env.BASE_URL;

function Reel({ side }: { side: 'l' | 'r' }) {
  return (
    <svg className={`ka-loader-reel ka-loader-reel--${side}`} viewBox="0 0 20 20" aria-hidden="true">
      <circle cx="10" cy="10" r="9.6" fill="#fff" stroke="#3b3b3b" strokeWidth=".5" />
      <circle cx="10" cy="10" r="8.1" fill="#3b3b3b" />
      <g fill="#fff">
        {[0, 60, 120, 180, 240, 300].map((deg) => (
          <rect key={deg} x="9.1" y="1.6" width="1.8" height="3" rx=".3" transform={`rotate(${deg} 10 10)`} />
        ))}
      </g>
      <circle cx="10" cy="10" r="2.2" fill="#fff" />
    </svg>
  );
}

export default function KaseetLoader({ width = 120 }: { width?: number }) {
  return (
    <div className="ka-loader" style={{ ['--ka-loader-w' as string]: `${width}px` }}>
      <div className="ka-loader-logo">
        <img src={`${BASE}kaseet-loader.webp`} alt="" width={260} height={192} decoding="async" />
        <Reel side="l" />
        <Reel side="r" />
      </div>
      <div className="ka-loader-tape" />
    </div>
  );
}
