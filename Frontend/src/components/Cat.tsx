// A little calico with a coin and a piggy bank.
export function Cat({ className = "" }: { className?: string }) {
  return (
    <svg
      className={className}
      aria-hidden="true"
      viewBox="0 0 230 171"
      fill="none"
      stroke="#593e32"
      strokeWidth="2.65"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <ellipse cx="120" cy="155" rx="97" ry="7" fill="#d8864224" stroke="none" />
      <g fill="#fffcf3">
        <path d="M145 132C193 151 181 105 197 99C219 92 215 150 164 151L143 148Z" />
        <path d="M191 107Q201 107 209 115C210 96 199 92 191 107Z" fill="#efa955" />
        <path d="M94 84Q73 115 93 148Q103 156 133 151Q178 161 170 129Q169 105 149 84Z" />
        <path d="M146 133Q159 145 143 152M128 143Q124 151 132 152" />
        <path d="M77 50Q74 30 79 16Q83 7 106 28Q121 24 137 29Q159 11 164 21Q169 33 166 54C194 117 47 114 77 50Z" />
      </g>
      <path d="M78 48Q76 29 80 17Q83 11 105 30Q103 47 78 48Z" fill="#ffbc69" stroke="none" />
      <path d="M140 30Q161 14 163 23Q166 32 165 51Q150 50 140 30" fill="#e8ab66" stroke="none" />
      <path d="M83 36L84 24L94 32M150 34L160 26L160 40" fill="#f39185" stroke="none" />
      <path d="M119 29L119 37M127 30L126 35" stroke="#e5ae78" strokeWidth="4" />
      <g fill="#49352d" stroke="none">
        <ellipse cx="100" cy="58" rx="3.7" ry="5" />
        <ellipse cx="143" cy="58" rx="3.7" ry="5" />
        <path d="M117 63Q121 60 125 63Q121 70 117 63" />
      </g>
      <path d="M121 65Q118 73 113 68M121 65Q124 73 129 68" strokeWidth="2" />
      <g stroke="none" fill="#ffb3a5">
        <ellipse cx="90" cy="69" rx="7" ry="4" />
        <ellipse cx="151" cy="69" rx="7" ry="4" />
      </g>
      <path d="M81 65L65 61M81 72L66 74M161 66L178 63M161 72L177 76" strokeWidth="1.8" />
      <path
        d="M49 96C46 86 42 83 59 90Q77 81 99 90L112 85L111 98C133 116 118 144 109 145L108 155H95L93 149Q77 153 57 149L54 155H41L40 144Q19 116 49 96Z"
        fill="#fda9a2"
      />
      <path d="M123 119Q139 113 130 108Q123 106 127 114Q134 123 141 113M65 94Q78 90 89 94" />
      <ellipse cx="38" cy="126" rx="14" ry="11" fill="#ffcbc4" />
      <path d="M33 124V128M42 124V128M58 115V117" strokeWidth="3.7" />
      <ellipse cx="65" cy="127" rx="7" ry="4" fill="#f28c83" stroke="none" />
      <path d="M155 99Q151 112 130 109C115 106 111 92 124 91Q131 91 136 95" fill="#fffcf3" />
      <circle cx="52" cy="56" r="13" fill="#ffce5f" />
      <path d="M48 50H56M48 54H56M53 51Q56 57 48 57L55 63" strokeWidth="1.75" />
      <g fill="#ffbc4a" stroke="none">
        <path d="M25 65Q25 77 35 78Q26 80 25 90Q23 80 15 78Q24 76 25 65M192 26Q193 40 204 41Q193 43 192 55Q190 43 180 41Q190 40 192 26" />
        <circle cx="207" cy="75" r="4" />
        <circle cx="54" cy="24" r="3" />
      </g>
    </svg>
  );
}
export function Brand() {
  return (
    <div className="brand">
      <img width="36" height="36" src="/paws.svg" alt="" />
      Pocket Paws
    </div>
  );
}
