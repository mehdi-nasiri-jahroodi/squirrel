import { useLayoutEffect, useRef, useState } from "react";

const HEIGHT = 11;
const LINE_WIDTH = 7;
const WAVE_LENGTH = 40;
const WAVE_HEIGHT = 2;
// A shorter line has no room for a wave.
const SHORTEST_WAVE = 20;
// Over this length the wave runs out, so it ends in the middle, level with the part after it.
const LEVEL_OUT = 14;

type WavyLineProps = {
  // Cut straight, because another part follows. Otherwise the end is round.
  hasFlatEnd: boolean;
};

// 1 along the line, and smoothly down to 0 at its end.
function fadeWave(distanceToEnd: number) {
  const share = Math.min(distanceToEnd / LEVEL_OUT, 1);
  return share * share * (3 - 2 * share);
}

function drawWave(width: number, hasFlatEnd: boolean) {
  const start = LINE_WIDTH / 2;
  // For a flat end the line runs to the edge of the drawing, which cuts off its round end.
  const length = hasFlatEnd ? width - start : width - LINE_WIDTH;
  const count = Math.ceil(length / 2);

  return Array.from({ length: count + 1 }, (_, index) => {
    const distance = (length * index) / count;
    const height = WAVE_HEIGHT * fadeWave(length - distance);
    const y = HEIGHT / 2 + height * Math.sin((2 * Math.PI * distance) / WAVE_LENGTH);
    return `${(start + distance).toFixed(2)},${y.toFixed(2)}`;
  }).join(" ");
}

// Fills the element around it. The wave keeps its length, so it is measured and not stretched.
export function WavyLine({ hasFlatEnd }: WavyLineProps) {
  const box = useRef<HTMLDivElement>(null);
  const [width, setWidth] = useState(0);

  useLayoutEffect(() => {
    const element = box.current;
    if (!element) return;
    setWidth(element.clientWidth);
    const observer = new ResizeObserver(() => setWidth(element.clientWidth));
    observer.observe(element);
    return () => observer.disconnect();
  }, []);

  return (
    <div ref={box} className="relative flex h-2.75 items-center">
      {width >= SHORTEST_WAVE ? (
        <svg
          aria-hidden
          width={width}
          height={HEIGHT}
          fill="none"
          stroke="currentColor"
          strokeWidth={LINE_WIDTH}
          strokeLinecap="round"
          strokeLinejoin="round"
          className="absolute overflow-hidden rtl:-scale-x-100"
        >
          <polyline points={drawWave(width, hasFlatEnd)} />
        </svg>
      ) : (
        <div
          className={`h-1.75 w-full bg-current ${hasFlatEnd ? "rounded-s-full" : "rounded-full"}`}
        />
      )}
    </div>
  );
}
