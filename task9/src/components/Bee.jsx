// A little bee that flies between plots (positions are % of the garden bed).
export default function Bee({ bee }) {
  return (
    <div
      className="bee"
      style={{
        left: `${bee.x}%`,
        top: `${bee.y}%`,
        transitionDuration: `${bee.duration}ms`,
      }}
      aria-hidden="true"
    >
      <div className={`bee-body ${bee.flip ? 'flip' : ''}`}>
        <svg viewBox="0 0 40 32" width="34" height="28">
          <ellipse className="wing w1" cx="16" cy="8" rx="7" ry="9" />
          <ellipse className="wing w2" cx="24" cy="8" rx="6" ry="8" />
          <ellipse cx="20" cy="19" rx="12" ry="9" fill="#ffd23f" />
          <path d="M15 11 Q13 19 15 27" stroke="#2b2118" strokeWidth="3.2" fill="none" />
          <path d="M22 10.5 Q20 19 22 27.5" stroke="#2b2118" strokeWidth="3.2" fill="none" />
          <circle cx="31" cy="18" r="4.5" fill="#2b2118" />
          <circle cx="32.5" cy="16.5" r="1.2" fill="#fff" />
          <path d="M8 19 L4 19" stroke="#2b2118" strokeWidth="2" strokeLinecap="round" />
        </svg>
      </div>
    </div>
  );
}
