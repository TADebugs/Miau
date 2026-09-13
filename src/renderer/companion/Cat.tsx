import { useEffect, useState, type CSSProperties } from "react";
import { CONFIG } from "../../shared/config";
import type { Gaze } from "../../shared/ipc";
import type { CatState } from "../../shared/ipc";

export function Cat({ state }: { state: CatState }) {
  const [gaze, setGaze] = useState<Gaze>({ x: 0, y: 0 });
  useEffect(() => window.api.subscribeGaze(setGaze), []);
  return (
    <svg
      className={`cat cat--${state}`}
      viewBox="0 0 180 140"
      aria-hidden="true"
    >
      <ellipse className="cat-shadow" cx="88" cy="129" rx="53" ry="6" />
      <path className="cat-tail" d="M122 117 C162 126 166 95 153 89" />
      <path
        className="cat-body"
        d="M52 119 C40 103 46 73 64 66 L64 42 L86 57 L108 43 L114 70 C134 85 139 113 122 125 L60 125 Z"
      />
      <path className="cat-chest" d="M76 90 Q98 77 114 96 L119 125 L72 125 Z" />
      <path
        className="cat-ear"
        d="M67 51 L79 59 L69 64 Z M103 54 L109 51 L110 65 Z"
      />
      <g className="cat-eyes">
        <ellipse className="cat-eye-white" cx="70" cy="81" rx="5" ry="6" />
        <ellipse className="cat-eye-white" cx="101" cy="81" rx="5" ry="6" />
        <g
          className="cat-pupils"
          data-gaze-x={gaze.x}
          data-gaze-y={gaze.y}
          style={
            {
              transform: `translate(${gaze.x * CONFIG.gazePupilX}px, ${gaze.y * CONFIG.gazePupilY}px)`,
              "--gaze-duration": `${CONFIG.gazeTransitionMs}ms`,
            } as CSSProperties
          }
        >
          <ellipse cx="70" cy="81" rx="1.8" ry="3" />
          <ellipse cx="101" cy="81" rx="1.8" ry="3" />
        </g>
      </g>
      <g className="cat-closed-eyes">
        <path d="M65 81 Q70 85 75 81 M96 81 Q101 85 106 81" />
      </g>
      <path
        className="cat-face"
        d="M82 87 L89 87 L85.5 90 Z M85.5 90 Q82 95 79 92 M85.5 90 Q89 95 92 92"
      />
      <path
        className="cat-whiskers"
        d="M60 88 L48 86 M60 93 L48 95 M112 88 L124 86 M112 93 L124 95"
      />
      <path className="cat-paws" d="M72 114 L72 125 M106 113 L106 125" />
      <g className="cat-snooze">
        <text x="131" y="51">
          z
        </text>
        <text x="148" y="33">
          z
        </text>
      </g>
    </svg>
  );
}
