export default function Flight() {
  return (
    <svg className="flight" viewBox="0 0 400 126" aria-hidden="true" focusable="false">
      <defs>
        <linearGradient id="trail">
          <stop stopColor="currentColor" stopOpacity="0" />
          <stop offset="1" stopColor="currentColor" />
        </linearGradient>
        <linearGradient id="paper" x2=".65" y2="1">
          <stop stopColor="#fff" />
          <stop offset=".55" stopColor="#ebf8ff" />
          <stop offset="1" stopColor="#9cd4ff" />
        </linearGradient>
        <linearGradient id="wing" x1=".75" y1="0" x2=".5" y2="1">
          <stop stopColor="#edfaff" />
          <stop offset="1" stopColor="#55adff" />
        </linearGradient>
        <linearGradient id="crease" x1=".1" y1="1" x2="1" y2="0">
          <stop stopColor="#2461d5" />
          <stop offset="1" stopColor="#61caff" />
        </linearGradient>
        <path id="spark" d="M0-7 Q.7-.7 6 0 Q.7.7 0 7 Q-.7.7-6 0 Q-.7-.7 0-7" />
      </defs>
      <path d="M-4 77C28 76 62 113 106 97C146 82 124 57 105 73C84 92 128 130 178 89"
        stroke="url(#trail)" fill="none" strokeWidth="1.6" strokeLinecap="round" strokeDasharray="4 6" />
      <g fill="currentColor">
        <use href="#spark" transform="translate(148 36) scale(.85)" />
        <use href="#spark" transform="translate(275 68) scale(1.2)" />
        <use href="#spark" transform="translate(258 94) scale(.55)" />
        <circle cx="133" cy="53" r="1.4" /><circle cx="290" cy="45" r="1.5" />
        <circle cx="189" cy="19" r="1.6" /><circle cx="307" cy="80" r="1" />
      </g>
      <g className="plane">
        <path fill="url(#paper)" d="M145 59 258 14 184 71Z" />
        <path fill="url(#crease)" d="M184 71 258 14 196 80 189 105Z" />
        <path fill="#2975d8" d="M189 105 196 77 215 86Z" />
        <path fill="url(#wing)" d="M195 77 258 14 229 98Z" />
        <path fill="#f3fbff" d="M195 77 258 14 198 76 229 98Z" />
      </g>
    </svg>
  );
}
