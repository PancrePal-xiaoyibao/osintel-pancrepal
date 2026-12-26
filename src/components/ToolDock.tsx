import React, { useRef, useState } from 'react';
import { Bot, MessageSquare, Plus, Send, X } from 'lucide-react';

const storageKey = 'osintel.tools.position';
const clamp = (n: number) => Math.min(1, Math.max(0, n));

export default function ToolDock({ english, onAssistant, onChat, onSubmit }: {
  english: boolean; onAssistant: () => void; onChat: () => void; onSubmit: () => void;
}) {
  const [expanded, setExpanded] = useState(false);
  const [position, setPosition] = useState(() => {
    try {
      const saved = JSON.parse(localStorage.getItem(storageKey) || 'null');
      if (Number.isFinite(saved?.x) && Number.isFinite(saved?.y)) return {x: clamp(saved.x), y: clamp(saved.y)};
    } catch {}
    return {x: 0, y: 1};
  });
  const drag = useRef<{id:number; x:number; y:number; offsetX:number; offsetY:number} | null>(null);
  const moved = useRef(false);
  function save(next: typeof position) {
    setPosition(next);
    try { localStorage.setItem(storageKey, JSON.stringify(next)); } catch {}
  }
  function move(e: React.PointerEvent<HTMLDivElement>, commit: boolean) {
    const d = drag.current;
    if (!d || d.id !== e.pointerId || (!moved.current && Math.hypot(e.clientX-d.x,e.clientY-d.y)<6)) return;
    moved.current = true;
    const {offsetWidth:w, offsetHeight:h} = e.currentTarget;
    const next = {
      x: clamp((e.clientX-d.offsetX-8)/Math.max(1, document.documentElement.clientWidth-w-16)),
      y: clamp((e.clientY-d.offsetY-8)/Math.max(1, innerHeight-h-16)),
    };
    if (commit) save(next);
    else setPosition(next);
  }
  const title = english ? 'Tools · drag or use arrow keys to move' : '工具组，可拖动或用方向键定位';
  return <div className="tool-dock" role="group" aria-label={title}
    data-side={position.x < .5 ? 'left' : 'right'}
    style={{'--dock-x': position.x, '--dock-y': position.y} as React.CSSProperties}
    onPointerDown={e => {
      if (e.button !== 0 || drag.current) return;
      const rect = e.currentTarget.getBoundingClientRect();
      drag.current = {id:e.pointerId, x:e.clientX, y:e.clientY, offsetX:e.clientX-rect.left, offsetY:e.clientY-rect.top};
      moved.current = false;
      (e.target as Element).closest('button')?.setPointerCapture(e.pointerId);
    }}
    onPointerMove={e => move(e, false)}
    onPointerUp={e => {
      move(e, true);
      drag.current = null;
    }}
    onPointerCancel={() => { drag.current = null; }}
    onClickCapture={e => { if (moved.current && e.detail) { e.stopPropagation(); moved.current = false; } }}
    onKeyDown={e => {
      if (e.key === 'Escape') setExpanded(false);
      if (!e.key.startsWith('Arrow')) return;
      e.preventDefault();
      const delta = e.key === 'ArrowLeft' || e.key === 'ArrowUp' ? -.1 : .1;
      const horizontal = e.key === 'ArrowLeft' || e.key === 'ArrowRight';
      const bottom = matchMedia('(max-width: 1150px), (max-height: 440px)').matches;
      save(horizontal
        ? {x:bottom ? clamp(position.x+delta) : Number(delta > 0), y:position.y}
        : {x:position.x, y:clamp(position.y+delta)});
    }}>
    <button type="button" title={title} aria-label={title} aria-expanded={expanded}
      onClick={() => setExpanded(!expanded)}>{expanded ? <X/> : <Plus/>}</button>
    {expanded && ([
      [Bot, english ? 'AI assistant' : 'AI 助手', onAssistant],
      [MessageSquare, english ? 'Research chat' : '医学研究对话', onChat],
      [Send, english ? 'Submit source' : '投递信源', onSubmit],
    ] as const).map(([Icon, name, action]) =>
      <button key={name} type="button" aria-label={name} title={name}
        onClick={() => { setExpanded(false); action(); }}><Icon size={19}/></button>)}
  </div>;
}
