import { useState, useEffect, useRef } from 'react';
import type { MouseEvent as ReactMouseEvent } from 'react';
import { X, Trash2 } from 'lucide-react';

export function getCenterCoordinates(element: HTMLElement, container: HTMLElement) {
  const elRect = element.getBoundingClientRect();
  const contRect = container.getBoundingClientRect();
  return {
    x: elRect.left - contRect.left + elRect.width / 2,
    y: elRect.top - contRect.top + elRect.height / 2 + container.scrollTop
  };
}

export interface VisualMappingBoardProps<T, U> {
  leftItems: T[];
  rightItems: U[];
  getLeftId: (item: T) => string;
  getLeftName: (item: T) => string;
  getRightId: (item: U) => string;
  getRightName: (item: U) => string;
  mappings: Array<{ rightId: string, leftIds: string[] }>;
  trashedLeftIds: string[];
  onMapToRight: (leftIds: string[], rightId: string) => void;
  onMapToTrash: (leftIds: string[]) => void;
  onUnlinkLeft: (leftId: string) => void;
  leftTitle: string;
  rightTitle: string;
}

export function VisualMappingBoard<T, U>({
  leftItems, rightItems, getLeftId, getLeftName, getRightId, getRightName,
  mappings, trashedLeftIds, onMapToRight, onMapToTrash, onUnlinkLeft, leftTitle, rightTitle
}: VisualMappingBoardProps<T, U>) {
  const containerRef = useRef<HTMLDivElement>(null);
  const leftColRef = useRef<HTMLDivElement>(null);
  const trashRef = useRef<HTMLDivElement>(null);
  
  const [lines, setLines] = useState<Array<{ x1: number, y1: number, x2: number, y2: number, id: string, toTrash?: boolean }>>([]);
  const [selectedLeftIds, setSelectedLeftIds] = useState<string[]>([]);

  // Dragging State
  const [isDraggingLine, setIsDraggingLine] = useState(false);
  const [dragCurrent, setDragCurrent] = useState({ x: 0, y: 0 });

  // Marquee State
  const [isMarquee, setIsMarquee] = useState(false);
  const [marqueeStart, setMarqueeStart] = useState({ x: 0, y: 0 });
  const [marqueeCurrent, setMarqueeCurrent] = useState({ x: 0, y: 0 });

  const leftRefs = useRef<Record<string, HTMLDivElement | null>>({});
  const rightRefs = useRef<Record<string, HTMLDivElement | null>>({});

  const updateLines = () => {
    if (!containerRef.current) return;
    const newLines = [];
    
    // Mapped lines
    for (const mapping of mappings) {
      const rightNode = rightRefs.current[mapping.rightId];
      if (!rightNode) continue;
      const rightCenter = getCenterCoordinates(rightNode, containerRef.current);

      for (const leftId of mapping.leftIds) {
        const leftNode = leftRefs.current[leftId];
        if (!leftNode) continue;
        const leftCenter = getCenterCoordinates(leftNode, containerRef.current);

        newLines.push({
          x1: leftCenter.x + leftNode.offsetWidth / 2,
          y1: leftCenter.y,
          x2: rightCenter.x - rightNode.offsetWidth / 2,
          y2: rightCenter.y,
          id: `${leftId}-${mapping.rightId}`
        });
      }
    }

    // Trashed lines
    if (trashRef.current) {
      const trashCenter = getCenterCoordinates(trashRef.current, containerRef.current);
      for (const leftId of trashedLeftIds) {
        const leftNode = leftRefs.current[leftId];
        if (!leftNode) continue;
        const leftCenter = getCenterCoordinates(leftNode, containerRef.current);
        newLines.push({
          x1: leftCenter.x + leftNode.offsetWidth / 2,
          y1: leftCenter.y,
          x2: trashCenter.x,
          y2: trashCenter.y - trashRef.current.offsetHeight / 2,
          id: `${leftId}-trash`,
          toTrash: true
        });
      }
    }

    setLines(newLines);
  };

  useEffect(() => {
    updateLines();
    window.addEventListener('resize', updateLines);
    return () => window.removeEventListener('resize', updateLines);
  });

  // Global mouse handlers for Drag and Marquee
  useEffect(() => {
    const handleMouseMove = (e: MouseEvent) => {
      if (!containerRef.current) return;
      const contRect = containerRef.current.getBoundingClientRect();
      const x = e.clientX - contRect.left;
      const y = e.clientY - contRect.top + containerRef.current.scrollTop;

      if (isDraggingLine) {
        setDragCurrent({ x, y });
      } else if (isMarquee) {
        setMarqueeCurrent({ x, y });
        // Calculate intersections
        const minX = Math.min(marqueeStart.x, x);
        const maxX = Math.max(marqueeStart.x, x);
        const minY = Math.min(marqueeStart.y, y);
        const maxY = Math.max(marqueeStart.y, y);

        const newSelected: string[] = [];
        leftItems.forEach(item => {
          const id = getLeftId(item);
          const el = leftRefs.current[id];
          if (el) {
            const elCenter = getCenterCoordinates(el, containerRef.current!);
            if (elCenter.x >= minX && elCenter.x <= maxX && elCenter.y >= minY && elCenter.y <= maxY) {
              newSelected.push(id);
            }
          }
        });
        setSelectedLeftIds(newSelected);
      }
    };

    const handleMouseUp = (e: MouseEvent) => {
      if (isDraggingLine) {
        // Find drop target
        const dropEl = document.elementFromPoint(e.clientX, e.clientY);
        const rightBox = dropEl?.closest('[data-right-id]');
        const rightId = rightBox?.getAttribute('data-right-id');
        const isTrash = dropEl?.closest('[data-trash-zone]');

        if (rightId) {
          onMapToRight(selectedLeftIds, rightId);
          setSelectedLeftIds([]);
        } else if (isTrash) {
          onMapToTrash(selectedLeftIds);
          setSelectedLeftIds([]);
        }
      }
      setIsDraggingLine(false);
      setIsMarquee(false);
    };

    if (isDraggingLine || isMarquee) {
      window.addEventListener('mousemove', handleMouseMove);
      window.addEventListener('mouseup', handleMouseUp);
    }
    return () => {
      window.removeEventListener('mousemove', handleMouseMove);
      window.removeEventListener('mouseup', handleMouseUp);
    };
  }, [isDraggingLine, isMarquee, marqueeStart, leftItems, getLeftId, onMapToRight, onMapToTrash, selectedLeftIds]);

  const handleLeftMouseDown = (e: ReactMouseEvent, id: string) => {
    e.stopPropagation();
    if (!containerRef.current) return;
    
    let activeIds = selectedLeftIds;
    if (!activeIds.includes(id)) {
      if (e.shiftKey) {
        activeIds = [...activeIds, id];
      } else {
        activeIds = [id];
      }
      setSelectedLeftIds(activeIds);
    }

    setIsDraggingLine(true);
    const contRect = containerRef.current.getBoundingClientRect();
    setDragCurrent({
      x: e.clientX - contRect.left,
      y: e.clientY - contRect.top + containerRef.current.scrollTop
    });
  };

  const handleColMouseDown = (e: ReactMouseEvent) => {
    if (e.button !== 0) return; // Only left click
    
    // If clicking on a child element that is draggable/clickable, we shouldn't start marquee.
    // Wait, the inner elements have e.stopPropagation() in handleLeftMouseDown, so this only runs on the column background.
    
    if (!containerRef.current) return;
    const contRect = containerRef.current.getBoundingClientRect();
    const x = e.clientX - contRect.left;
    const y = e.clientY - contRect.top + containerRef.current.scrollTop;
    setMarqueeStart({ x, y });
    setMarqueeCurrent({ x, y });
    setIsMarquee(true);
    if (!e.shiftKey) setSelectedLeftIds([]);
  };

  const isLeftMapped = (id: string) => mappings.some(m => m.leftIds.includes(id));
  const isLeftTrashed = (id: string) => trashedLeftIds.includes(id);

  return (
    <div className="relative w-full flex-1 min-h-[300px] flex flex-col select-none border border-slate-700 rounded-lg overflow-hidden bg-slate-900">
      {/* Scrollable Container */}
      <div className="relative w-full h-full overflow-y-auto custom-scrollbar flex flex-col" ref={containerRef} onScroll={updateLines}>
        {/* SVG Container wrapping the exact scrollHeight of the content */}
        <div className="relative min-h-full flex flex-col">
          <svg className="absolute inset-0 w-full h-full pointer-events-none z-10">
          {lines.map(l => (
            <path
              key={l.id}
              d={`M ${l.x1} ${l.y1} C ${(l.x1 + l.x2) / 2} ${l.y1}, ${(l.x1 + l.x2) / 2} ${l.y2}, ${l.x2} ${l.y2}`}
              fill="none"
              stroke={l.toTrash ? '#ef4444' : '#3b82f6'}
              strokeWidth="2"
              strokeDasharray={l.toTrash ? "2 4" : "4 2"}
              className="opacity-70"
            />
          ))}
          {/* Dragging Lines */}
          {isDraggingLine && selectedLeftIds.map(id => {
            const leftNode = leftRefs.current[id];
            if (!leftNode || !containerRef.current) return null;
            const leftCenter = getCenterCoordinates(leftNode, containerRef.current);
            const x1 = leftCenter.x + leftNode.offsetWidth / 2;
            const y1 = leftCenter.y;
            return (
              <path
                key={`drag-${id}`}
                d={`M ${x1} ${y1} C ${(x1 + dragCurrent.x) / 2} ${y1}, ${(x1 + dragCurrent.x) / 2} ${dragCurrent.y}, ${dragCurrent.x} ${dragCurrent.y}`}
                fill="none"
                stroke="#60a5fa"
                strokeWidth="2"
                strokeDasharray="4 2"
                className="opacity-90 animate-pulse"
              />
            );
          })}
          {/* Marquee Box */}
          {isMarquee && (
            <rect
              x={Math.min(marqueeStart.x, marqueeCurrent.x)}
              y={Math.min(marqueeStart.y, marqueeCurrent.y)}
              width={Math.abs(marqueeCurrent.x - marqueeStart.x)}
              height={Math.abs(marqueeCurrent.y - marqueeStart.y)}
              fill="rgba(59, 130, 246, 0.1)"
              stroke="#3b82f6"
              strokeWidth="1"
              strokeDasharray="4 4"
            />
          )}
        </svg>
        
        <div className="flex flex-1 p-4 relative z-20 gap-8 pb-16">
          {/* Left Column */}
          <div className="w-1/2 flex flex-col gap-3 min-h-[300px]" onMouseDown={handleColMouseDown} ref={leftColRef}>
            <h3 className="text-slate-400 font-bold text-sm mb-2 text-center sticky top-0 bg-slate-900/90 py-2 backdrop-blur-sm pointer-events-none">{leftTitle}</h3>
            {leftItems.map(item => {
              const id = getLeftId(item);
              const isSelected = selectedLeftIds.includes(id);
              const mapped = isLeftMapped(id);
              const trashed = isLeftTrashed(id);
              return (
                <div 
                  key={id}
                  ref={el => { leftRefs.current[id] = el; }}
                  onMouseDown={(e) => handleLeftMouseDown(e, id)}
                  className={`p-3 rounded border text-sm transition-all select-none
                    ${isSelected ? 'bg-blue-900/50 border-blue-500 shadow-[0_0_10px_rgba(59,130,246,0.5)] cursor-grabbing' : 'cursor-grab'}
                    ${trashed ? 'bg-slate-900 border-red-900 text-red-700 opacity-50' : mapped ? 'bg-slate-800 border-emerald-500/50 text-emerald-200' : 'bg-slate-800 border-slate-600 hover:border-blue-400'}
                  `}
                >
                  <div className="flex justify-between items-center pointer-events-none">
                    <span>{getLeftName(item)}</span>
                    {mapped && <span className="text-emerald-500/50 text-xs">已映射</span>}
                    {trashed && <span className="text-red-500/50 text-xs">废弃</span>}
                  </div>
                </div>
              );
            })}
          </div>

          {/* Right Column */}
          <div className="w-1/2 flex flex-col gap-3">
            <h3 className="text-slate-400 font-bold text-sm mb-2 text-center sticky top-0 bg-slate-900/90 py-2 backdrop-blur-sm pointer-events-none">{rightTitle}</h3>
            {rightItems.map(item => {
              const id = getRightId(item);
              const mapping = mappings.find(m => m.rightId === id);
              const mappedLefts = mapping ? mapping.leftIds : [];
              return (
                <div 
                  key={id}
                  ref={el => { rightRefs.current[id] = el; }}
                  data-right-id={id}
                  className={`p-3 rounded border text-sm transition-all relative ${mappedLefts.length > 0 ? 'bg-slate-800 border-emerald-500/50' : 'bg-slate-800 border-slate-600'} ${isDraggingLine ? 'hover:bg-blue-900/30 hover:border-blue-400 border-dashed cursor-crosshair' : ''}`}
                >
                  <div className="font-bold text-slate-200">{getRightName(item)}</div>
                  {mappedLefts.length > 0 && (
                    <div className="mt-2 space-y-1">
                      {mappedLefts.map(lId => {
                        const lItem = leftItems.find(x => getLeftId(x) === lId);
                        if (!lItem) return null;
                        return (
                          <div key={lId} className="flex justify-between items-center bg-slate-900 px-2 py-1 rounded text-xs text-slate-400 border border-slate-700">
                            <span>{getLeftName(lItem)}</span>
                            <button onClick={() => onUnlinkLeft(lId)} className="text-slate-500 hover:text-red-400 hover:bg-slate-800 p-1 rounded" title="取消映射">
                              <X size={12} />
                            </button>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </div>
      </div>
      
      {/* Floating Trash Zone */}
      <div 
        data-trash-zone="true"
        ref={trashRef}
        className={`absolute bottom-4 left-4 right-4 p-2 rounded-lg border-2 border-dashed flex items-center justify-center gap-2 transition-all z-30 shadow-xl backdrop-blur-md
          ${isDraggingLine ? 'border-red-500 bg-red-900/40 text-red-400' : 'border-slate-600 bg-slate-800/90 text-slate-500'}
        `}
      >
        <Trash2 size={18} />
        <span className="font-bold text-sm">拖动至此处删除</span>
      </div>
    </div>
  );
}
