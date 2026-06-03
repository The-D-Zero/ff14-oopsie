import { useState, useEffect, useMemo, useRef } from 'react';
import type { BossProfile, BossPart, Mechanic, MistakeMigration } from '../store';
import { useAppStore } from '../store';
import { X, ArrowRight, Save, ShieldAlert, CheckCircle2, Link as LinkIcon } from 'lucide-react';

interface BossMergeModalProps {
  importedProfile: BossProfile;
  onClose: () => void;
  initialTargetBossId?: string;
}

interface MechMapping {
  newMech: Mechanic;
  oldMechIds: string[];
}

interface PartMapping {
  newPart: BossPart;
  oldPartIds: string[];
  mechMappings: MechMapping[];
}

function getCenterCoordinates(element: HTMLElement, container: HTMLElement) {
  const elRect = element.getBoundingClientRect();
  const contRect = container.getBoundingClientRect();
  return {
    x: elRect.left - contRect.left + elRect.width / 2,
    y: elRect.top - contRect.top + elRect.height / 2 + container.scrollTop
  };
}

interface VisualMappingBoardProps<T, U> {
  leftItems: T[];
  rightItems: U[];
  getLeftId: (item: T) => string;
  getLeftName: (item: T) => string;
  getRightId: (item: U) => string;
  getRightName: (item: U) => string;
  mappings: Array<{ rightId: string, leftIds: string[] }>;
  onToggleMapping: (leftId: string, rightId: string) => void;
  leftTitle: string;
  rightTitle: string;
}

function VisualMappingBoard<T, U>({
  leftItems, rightItems, getLeftId, getLeftName, getRightId, getRightName,
  mappings, onToggleMapping, leftTitle, rightTitle
}: VisualMappingBoardProps<T, U>) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [lines, setLines] = useState<Array<{ x1: number, y1: number, x2: number, y2: number, id: string }>>([]);
  const [activeLeftId, setActiveLeftId] = useState<string | null>(null);

  const leftRefs = useRef<Record<string, HTMLDivElement | null>>({});
  const rightRefs = useRef<Record<string, HTMLDivElement | null>>({});

  const updateLines = () => {
    if (!containerRef.current) return;
    const newLines = [];
    for (const mapping of mappings) {
      const rightNode = rightRefs.current[mapping.rightId];
      if (!rightNode) continue;
      const rightCenter = getCenterCoordinates(rightNode, containerRef.current);

      for (const leftId of mapping.leftIds) {
        const leftNode = leftRefs.current[leftId];
        if (!leftNode) continue;
        const leftCenter = getCenterCoordinates(leftNode, containerRef.current);

        newLines.push({
          x1: leftCenter.x + leftNode.offsetWidth / 2, // right edge of left node
          y1: leftCenter.y,
          x2: rightCenter.x - rightNode.offsetWidth / 2, // left edge of right node
          y2: rightCenter.y,
          id: `${leftId}-${mapping.rightId}`
        });
      }
    }
    setLines(newLines);
  };

  useEffect(() => {
    updateLines();
    window.addEventListener('resize', updateLines);
    return () => window.removeEventListener('resize', updateLines);
  }); // run after every render

  const isLeftMapped = (leftId: string) => mappings.some(m => m.leftIds.includes(leftId));

  return (
    <div className="relative w-full h-[400px] bg-slate-900 border border-slate-700 rounded-lg overflow-auto custom-scrollbar" ref={containerRef} onScroll={updateLines}>
      <svg className="absolute inset-0 w-full h-full pointer-events-none z-10" style={{ minHeight: '100%' }}>
        {lines.map(l => (
          <path
            key={l.id}
            d={`M ${l.x1} ${l.y1} C ${(l.x1 + l.x2) / 2} ${l.y1}, ${(l.x1 + l.x2) / 2} ${l.y2}, ${l.x2} ${l.y2}`}
            fill="none"
            stroke="#3b82f6"
            strokeWidth="2"
            strokeDasharray="4 2"
            className="opacity-70 animate-pulse"
          />
        ))}
      </svg>
      
      <div className="flex justify-between min-h-full p-4 relative z-20">
        {/* Left Column */}
        <div className="w-5/12 flex flex-col gap-3">
          <h3 className="text-slate-400 font-bold text-sm mb-2 text-center sticky top-0 bg-slate-900/90 py-2 backdrop-blur-sm">{leftTitle}</h3>
          {leftItems.map(item => {
            const id = getLeftId(item);
            const isActive = activeLeftId === id;
            const mapped = isLeftMapped(id);
            return (
              <div 
                key={id}
                ref={el => { leftRefs.current[id] = el; }}
                onClick={() => setActiveLeftId(isActive ? null : id)}
                className={`p-3 rounded border text-sm cursor-pointer transition-all ${isActive ? 'bg-blue-900/50 border-blue-500 shadow-[0_0_10px_rgba(59,130,246,0.5)]' : mapped ? 'bg-slate-800 border-emerald-500/50 text-emerald-200' : 'bg-slate-800 border-slate-600 hover:border-blue-400'}`}
              >
                {getLeftName(item)}
              </div>
            );
          })}
        </div>

        {/* Right Column */}
        <div className="w-5/12 flex flex-col gap-3">
          <h3 className="text-slate-400 font-bold text-sm mb-2 text-center sticky top-0 bg-slate-900/90 py-2 backdrop-blur-sm">{rightTitle}</h3>
          {rightItems.map(item => {
            const id = getRightId(item);
            const mapping = mappings.find(m => m.rightId === id);
            const isMapped = mapping && mapping.leftIds.length > 0;
            return (
              <div 
                key={id}
                ref={el => { rightRefs.current[id] = el; }}
                onClick={() => {
                  if (activeLeftId) {
                    onToggleMapping(activeLeftId, id);
                    setActiveLeftId(null);
                  }
                }}
                className={`p-3 rounded border text-sm transition-all ${activeLeftId ? 'cursor-pointer hover:bg-blue-900/30 border-blue-400 border-dashed' : 'cursor-default'} ${isMapped ? 'bg-slate-800 border-emerald-500/50 text-emerald-200' : 'bg-slate-800 border-slate-600'}`}
              >
                {getRightName(item)}
                {activeLeftId && <div className="text-xs text-blue-400 mt-1 flex items-center gap-1"><LinkIcon size={12}/> 点击以连接</div>}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}

export function BossMergeModal({ importedProfile, onClose, initialTargetBossId }: BossMergeModalProps) {
  const { bossProfiles, mergeBossProfile, importBossProfile } = useAppStore();
  
  const [step, setStep] = useState<1 | 2 | 3>(1);
  const [isNewBoss, setIsNewBoss] = useState<boolean>(!initialTargetBossId);
  const [targetBossId, setTargetBossId] = useState<string>(initialTargetBossId || (bossProfiles[0]?.id ?? ''));

  const [partMappings, setPartMappings] = useState<PartMapping[]>([]);
  const [activePartTabIndex, setActivePartTabIndex] = useState<number>(0);

  const targetBoss = useMemo(() => bossProfiles.find(b => b.id === targetBossId), [bossProfiles, targetBossId]);

  // Step 2 Initialization
  useEffect(() => {
    if (step === 2 && !isNewBoss && targetBoss && partMappings.length === 0) {
      const pMappings: PartMapping[] = [];
      const mappedOldPartIds = new Set<string>();

      for (const np of importedProfile.parts) {
        let matchedOld = targetBoss.parts.find(op => np.exportPresetMapTo && op.name === np.exportPresetMapTo && !mappedOldPartIds.has(op.id));
        if (!matchedOld) {
          matchedOld = targetBoss.parts.find(op => op.name === np.name && !mappedOldPartIds.has(op.id));
        }
        
        const oldPartIds = matchedOld ? [matchedOld.id] : [];
        if (matchedOld) mappedOldPartIds.add(matchedOld.id);

        pMappings.push({
          newPart: np,
          oldPartIds,
          mechMappings: [] // will init in step 3 or when clicking
        });
      }
      setPartMappings(pMappings);
    }
  }, [step, isNewBoss, targetBoss, importedProfile, partMappings.length]);

  // Init mech mappings for a part when switching to it
  useEffect(() => {
    if (step === 3 && targetBoss) {
      setPartMappings(prev => {
        const next = [...prev];
        const currentPMap = next[activePartTabIndex];
        if (currentPMap && currentPMap.mechMappings.length === 0) {
          // gather old mechanics from all mapped old parts
          const oldMechs: Mechanic[] = [];
          for (const oldPartId of currentPMap.oldPartIds) {
            const op = targetBoss.parts.find(p => p.id === oldPartId);
            if (op) oldMechs.push(...op.mechanics);
          }

          const mMappings: MechMapping[] = [];
          const mappedOldMechIds = new Set<string>();

          for (const nm of currentPMap.newPart.mechanics) {
            let matchedOld = oldMechs.find(om => nm.exportPresetMapTo && om.shortName === nm.exportPresetMapTo && !mappedOldMechIds.has(om.id));
            if (!matchedOld) {
              matchedOld = oldMechs.find(om => om.shortName === nm.shortName && !mappedOldMechIds.has(om.id));
            }
            const oldMechIds = matchedOld ? [matchedOld.id] : [];
            if (matchedOld) mappedOldMechIds.add(matchedOld.id);
            mMappings.push({ newMech: nm, oldMechIds });
          }
          currentPMap.mechMappings = mMappings;
        }
        return next;
      });
    }
  }, [step, activePartTabIndex, targetBoss]);


  const handleApply = () => {
    if (isNewBoss) {
      importBossProfile(importedProfile);
      onClose();
      return;
    }

    if (!targetBoss) return;

    const mergedParts: BossPart[] = [];
    const migrations: MistakeMigration[] = [];

    // Track which old parts/mechs are mapped to avoid duplicating them
    const mappedOldPartIds = new Set<string>();
    const mappedOldMechIds = new Set<string>();

    for (const pMap of partMappings) {
      const primaryOldPartId = pMap.oldPartIds.length > 0 ? pMap.oldPartIds[0] : null;
      const partIdToUse = primaryOldPartId || pMap.newPart.id;

      pMap.oldPartIds.forEach(id => mappedOldPartIds.add(id));

      const mergedMechanics: Mechanic[] = [];

      for (const mMap of pMap.mechMappings) {
        const primaryOldMechId = mMap.oldMechIds.length > 0 ? mMap.oldMechIds[0] : null;
        const mechIdToUse = primaryOldMechId || mMap.newMech.id;

        mMap.oldMechIds.forEach(id => mappedOldMechIds.add(id));

        // Merge error points from ALL mapped old mechs
        const mergedEp = [...mMap.newMech.errorPoints];
        const epNames = new Set(mergedEp.map(ep => ep.name));

        for (const oldMechId of mMap.oldMechIds) {
          // find this old mech
          let oldMech: Mechanic | undefined;
          for (const opId of pMap.oldPartIds) {
            const op = targetBoss.parts.find(p => p.id === opId);
            if (op) {
              const m = op.mechanics.find(mx => mx.id === oldMechId);
              if (m) { oldMech = m; break; }
            }
          }
          if (oldMech) {
            for (const ep of oldMech.errorPoints) {
              if (!epNames.has(ep.name)) {
                mergedEp.push(ep);
                epNames.add(ep.name);
              }
            }
          }
          // Migration
          if (oldMechId !== mechIdToUse) {
            migrations.push({
              oldMechanicId: oldMechId,
              newMechanicId: mechIdToUse,
              newPartId: partIdToUse
            });
          }
        }

        mergedMechanics.push({
          ...mMap.newMech,
          id: mechIdToUse,
          errorPoints: mergedEp
        });
      }

      // Append unmapped old mechanics from mapped old parts
      for (const opId of pMap.oldPartIds) {
        const op = targetBoss.parts.find(p => p.id === opId);
        if (op) {
          for (const om of op.mechanics) {
            if (!mappedOldMechIds.has(om.id)) {
              mergedMechanics.push(om); // Kept!
            }
          }
        }
      }

      mergedParts.push({
        ...pMap.newPart,
        id: partIdToUse,
        mechanics: mergedMechanics
      });
    }

    // Append unmapped old parts
    for (const op of targetBoss.parts) {
      if (!mappedOldPartIds.has(op.id)) {
        mergedParts.push(op); // Kept!
      }
    }

    const finalProfile: BossProfile = {
      ...importedProfile,
      id: targetBoss.id,
      parts: mergedParts
    };

    mergeBossProfile(targetBoss.id, finalProfile, migrations);
    onClose();
  };

  const renderStep1 = () => (
    <div className="space-y-6">
      <div className="bg-blue-900/30 border border-blue-500/50 p-4 rounded-lg">
        <h4 className="font-bold text-blue-400 mb-2 flex items-center gap-2"><ShieldAlert size={18} /> 导入模式选择</h4>
        <p className="text-sm text-blue-200">
          您正在导入副本 <strong>{importedProfile.name}</strong>。<br/>
          如果您选择合并到现有副本，可以保留之前的犯错记录数据，避免数据断层。
        </p>
      </div>

      <div className="space-y-4">
        <label className="flex items-start gap-3 p-4 border border-slate-700 rounded-lg cursor-pointer hover:bg-slate-800 transition-colors">
          <input type="radio" name="mode" checked={isNewBoss} onChange={() => setIsNewBoss(true)} className="mt-1" />
          <div>
            <div className="font-bold text-white">作为新副本导入</div>
            <div className="text-sm text-slate-400">将新建一个独立的副本，原有数据不受任何影响。</div>
          </div>
        </label>

        <label className={`flex items-start gap-3 p-4 border border-slate-700 rounded-lg cursor-pointer transition-colors ${!isNewBoss ? 'bg-slate-800 border-blue-500' : 'hover:bg-slate-800'}`}>
          <input type="radio" name="mode" checked={!isNewBoss} onChange={() => setIsNewBoss(false)} className="mt-1" />
          <div className="flex-1">
            <div className="font-bold text-white">合并到现有副本 (推荐)</div>
            <div className="text-sm text-slate-400 mb-3">覆盖更新机制排轴，但保留原有错因ID与历史犯错数据。</div>
            {!isNewBoss && (
              <select 
                value={targetBossId} 
                onChange={(e) => setTargetBossId(e.target.value)}
                className="w-full bg-slate-900 border border-slate-600 rounded px-3 py-2 text-white text-sm"
              >
                {bossProfiles.length === 0 && <option value="" disabled>当前没有可合并的副本</option>}
                {bossProfiles.map(b => (
                  <option key={b.id} value={b.id}>{b.name}</option>
                ))}
              </select>
            )}
          </div>
        </label>
      </div>
    </div>
  );

  const renderStep2 = () => {
    if (!targetBoss) return null;
    const boardMappings = partMappings.map(pm => ({
      rightId: pm.newPart.id,
      leftIds: pm.oldPartIds
    }));

    const handleToggleMapping = (oldPartId: string, newPartId: string) => {
      setPartMappings(prev => {
        const next = [...prev];
        
        // Remove oldPartId from any existing mappings
        for (const pm of next) {
          pm.oldPartIds = pm.oldPartIds.filter(id => id !== oldPartId);
        }

        // Add to the clicked newPart
        const targetPm = next.find(pm => pm.newPart.id === newPartId);
        if (targetPm) {
          targetPm.oldPartIds.push(oldPartId);
        }
        
        return next;
      });
    };

    return (
      <div className="space-y-4">
        <p className="text-sm text-slate-300">
          <strong>操作提示：</strong>点击左侧的一个旧阶段（发光），然后点击右侧的一个新阶段即可将它们连线映射！支持将多个旧阶段映射到同一个新阶段。
        </p>
        <VisualMappingBoard
          leftItems={targetBoss.parts}
          rightItems={partMappings.map(pm => pm.newPart)}
          getLeftId={p => p.id}
          getLeftName={p => p.name}
          getRightId={p => p.id}
          getRightName={p => p.name}
          mappings={boardMappings}
          onToggleMapping={handleToggleMapping}
          leftTitle="您的旧阶段"
          rightTitle="导入的新阶段"
        />
        <p className="text-xs text-slate-500 text-center">未被映射的旧阶段将被自动保留并追加至末尾。</p>
      </div>
    );
  };

  const renderStep3 = () => {
    if (!targetBoss) return null;
    const activePMap = partMappings[activePartTabIndex];
    if (!activePMap) return null;

    const oldMechs: Mechanic[] = [];
    for (const opId of activePMap.oldPartIds) {
      const op = targetBoss.parts.find(p => p.id === opId);
      if (op) oldMechs.push(...op.mechanics);
    }

    const boardMappings = activePMap.mechMappings.map(mm => ({
      rightId: mm.newMech.id,
      leftIds: mm.oldMechIds
    }));

    const handleToggleMapping = (oldMechId: string, newMechId: string) => {
      setPartMappings(prev => {
        const next = [...prev];
        const pmap = next[activePartTabIndex];
        
        // Remove oldMechId from any mappings in this part
        for (const mm of pmap.mechMappings) {
          mm.oldMechIds = mm.oldMechIds.filter(id => id !== oldMechId);
        }

        // Add to clicked new mech
        const targetMm = pmap.mechMappings.find(mm => mm.newMech.id === newMechId);
        if (targetMm) {
          targetMm.oldMechIds.push(oldMechId);
        }
        return next;
      });
    };

    return (
      <div className="flex flex-col h-full space-y-4">
        <p className="text-sm text-slate-300">
          现在请为每个阶段处理内部的机制映射。**同样支持多个旧机制合并为一个新机制！历史错误记录会自动迁移汇聚。**
        </p>

        {/* Tabs */}
        <div className="flex gap-2 overflow-x-auto pb-2 border-b border-slate-700 custom-scrollbar">
          {partMappings.map((pMap, idx) => (
            <button
              key={pMap.newPart.id}
              onClick={() => setActivePartTabIndex(idx)}
              className={`px-4 py-2 rounded-t-lg text-sm whitespace-nowrap transition-colors ${
                idx === activePartTabIndex ? 'bg-slate-700 text-white font-medium border-b-2 border-blue-500' : 'bg-slate-800/50 text-slate-400 hover:bg-slate-700 hover:text-slate-200'
              }`}
            >
              {pMap.newPart.name}
            </button>
          ))}
        </div>

        {/* Tab Content */}
        <div className="flex-1 space-y-4">
          {oldMechs.length > 0 ? (
            <VisualMappingBoard
              leftItems={oldMechs}
              rightItems={activePMap.newPart.mechanics}
              getLeftId={m => m.id}
              getLeftName={m => m.shortName}
              getRightId={m => m.id}
              getRightName={m => m.shortName}
              mappings={boardMappings}
              onToggleMapping={handleToggleMapping}
              leftTitle="当前阶段内旧机制"
              rightTitle="导入的新机制"
            />
          ) : (
            <div className="p-8 text-center text-slate-500 italic bg-slate-900 rounded-lg border border-slate-700">
              此为一个全新的阶段，所有机制将作为新增项直接导入，无需映射。
            </div>
          )}
          <p className="text-xs text-slate-500 text-center">未连线的旧机制将自动保留不丢失。</p>
        </div>
      </div>
    );
  };

  return (
    <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
      <div className="bg-slate-900 border border-slate-700 shadow-2xl rounded-xl w-full max-w-4xl flex flex-col h-[90vh]">
        {/* Header */}
        <div className="flex justify-between items-center p-4 border-b border-slate-700 bg-slate-800/50 shrink-0">
          <h2 className="text-lg font-bold text-white flex items-center gap-2">
            可视化导入合并向导 - {importedProfile.name}
          </h2>
          <button onClick={onClose} className="text-slate-400 hover:text-white">
            <X size={20} />
          </button>
        </div>

        {/* Content */}
        <div className="p-4 overflow-y-auto flex-1 flex flex-col">
          {step === 1 && renderStep1()}
          {step === 2 && renderStep2()}
          {step === 3 && renderStep3()}
        </div>

        {/* Footer */}
        <div className="p-4 border-t border-slate-700 bg-slate-800/50 flex justify-between items-center shrink-0">
          <div>
            {step > 1 && (
              <button 
                onClick={() => setStep(s => s - 1 as any)} 
                className="text-slate-400 hover:text-white px-3 py-1.5 text-sm"
              >
                返回上一步
              </button>
            )}
          </div>
          <div className="flex gap-3">
            <button 
              onClick={onClose} 
              className="px-4 py-2 text-sm text-slate-300 hover:text-white"
            >
              取消
            </button>
            {isNewBoss ? (
              <button 
                onClick={handleApply} 
                className="px-4 py-2 bg-blue-600 hover:bg-blue-500 text-white rounded text-sm font-medium flex items-center gap-1 transition-colors"
              >
                <CheckCircle2 size={16} /> 确认导入新副本
              </button>
            ) : (
              step < 3 ? (
                <button 
                  onClick={() => setStep(s => s + 1 as any)} 
                  disabled={!targetBossId}
                  className="px-4 py-2 bg-blue-600 hover:bg-blue-500 disabled:bg-slate-700 disabled:text-slate-500 text-white rounded text-sm font-medium flex items-center gap-1 transition-colors"
                >
                  下一步 <ArrowRight size={16} />
                </button>
              ) : (
                <button 
                  onClick={handleApply} 
                  className="px-4 py-2 bg-emerald-600 hover:bg-emerald-500 text-white rounded text-sm font-medium flex items-center gap-1 transition-colors"
                >
                  <Save size={16} /> 完成合并并迁移数据
                </button>
              )
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
