import { useState, useEffect, useMemo } from 'react';
import type { BossProfile, BossPart, Mechanic } from '../store';
import { useAppStore } from '../store';
import { X, ArrowRight, Save, ShieldAlert, CheckCircle2 } from 'lucide-react';

interface BossMergeModalProps {
  importedProfile: BossProfile;
  onClose: () => void;
  initialTargetBossId?: string;
}

interface MechMapping {
  newMech: Mechanic;
  oldMechId: string | null;
}

interface OldMechState {
  oldMech: Mechanic;
  keep: boolean;
}

interface PartMapping {
  newPart: BossPart;
  oldPartId: string | null;
  mechMappings: MechMapping[];
  unmappedOldMechs: OldMechState[];
}

interface OldPartState {
  oldPart: BossPart;
  keep: boolean;
}

function initMechMappings(oldMechs: Mechanic[], newMechs: Mechanic[]) {
  const mechMappings: MechMapping[] = [];
  const mappedOldMechIds = new Set<string>();

  for (const nm of newMechs) {
    let matchedOld = oldMechs.find(om => nm.exportPresetMapTo && om.shortName === nm.exportPresetMapTo && !mappedOldMechIds.has(om.id));
    if (!matchedOld) {
      matchedOld = oldMechs.find(om => om.shortName === nm.shortName && !mappedOldMechIds.has(om.id));
    }
    
    if (matchedOld) {
      mappedOldMechIds.add(matchedOld.id);
      mechMappings.push({ newMech: nm, oldMechId: matchedOld.id });
    } else {
      mechMappings.push({ newMech: nm, oldMechId: null });
    }
  }

  const unmappedOldMechs = oldMechs
    .filter(om => !mappedOldMechIds.has(om.id))
    .map(om => ({ oldMech: om, keep: false }));

  return { mechMappings, unmappedOldMechs };
}

export function BossMergeModal({ importedProfile, onClose, initialTargetBossId }: BossMergeModalProps) {
  const { bossProfiles, mergeBossProfile, importBossProfile } = useAppStore();
  
  const [step, setStep] = useState<1 | 2 | 3>(1);
  const [isNewBoss, setIsNewBoss] = useState<boolean>(!initialTargetBossId);
  const [targetBossId, setTargetBossId] = useState<string>(initialTargetBossId || (bossProfiles[0]?.id ?? ''));

  const [partMappings, setPartMappings] = useState<PartMapping[]>([]);
  const [unmappedOldParts, setUnmappedOldParts] = useState<OldPartState[]>([]);
  const [activePartTabIndex, setActivePartTabIndex] = useState<number>(0);

  const targetBoss = useMemo(() => bossProfiles.find(b => b.id === targetBossId), [bossProfiles, targetBossId]);

  // Step 2 Initialization
  useEffect(() => {
    if (step === 2 && !isNewBoss && targetBoss) {
      const pMappings: PartMapping[] = [];
      const mappedOldPartIds = new Set<string>();

      for (const np of importedProfile.parts) {
        let matchedOld = targetBoss.parts.find(op => np.exportPresetMapTo && op.name === np.exportPresetMapTo && !mappedOldPartIds.has(op.id));
        if (!matchedOld) {
          matchedOld = targetBoss.parts.find(op => op.name === np.name && !mappedOldPartIds.has(op.id));
        }
        
        if (matchedOld) {
          mappedOldPartIds.add(matchedOld.id);
          pMappings.push({
            newPart: np,
            oldPartId: matchedOld.id,
            ...initMechMappings(matchedOld.mechanics, np.mechanics)
          });
        } else {
          pMappings.push({
            newPart: np,
            oldPartId: null,
            mechMappings: np.mechanics.map(nm => ({ newMech: nm, oldMechId: null })),
            unmappedOldMechs: []
          });
        }
      }

      const uOldParts = targetBoss.parts
        .filter(op => !mappedOldPartIds.has(op.id))
        .map(op => ({ oldPart: op, keep: false }));

      setPartMappings(pMappings);
      setUnmappedOldParts(uOldParts);
    }
  }, [step, isNewBoss, targetBoss, importedProfile]);

  const handleApply = () => {
    if (isNewBoss) {
      importBossProfile(importedProfile);
      onClose();
      return;
    }

    if (!targetBoss) return;

    // Construct the merged boss profile
    const mergedParts: BossPart[] = [];

    for (const pMap of partMappings) {
      const oldPart = targetBoss.parts.find(p => p.id === pMap.oldPartId);
      const partIdToUse = oldPart ? oldPart.id : pMap.newPart.id;

      const mergedMechanics: Mechanic[] = [];

      // Add mapped and new mechanics (keeping new order)
      for (const mMap of pMap.mechMappings) {
        if (mMap.oldMechId && oldPart) {
          const oldMech = oldPart.mechanics.find(m => m.id === mMap.oldMechId);
          if (oldMech) {
            // Merge error points: keep old, append new un-matched error points
            const mergedEp = [...oldMech.errorPoints];
            const oldEpNames = new Set(oldMech.errorPoints.map(ep => ep.name));
            for (const newEp of mMap.newMech.errorPoints) {
              if (!oldEpNames.has(newEp.name)) {
                mergedEp.push(newEp);
              }
            }
            mergedMechanics.push({
              ...mMap.newMech,
              id: oldMech.id, // KEEP OLD ID
              errorPoints: mergedEp
            });
          }
        } else {
          // New mechanic
          mergedMechanics.push(mMap.newMech);
        }
      }

      // Append kept old mechanics
      for (const uMech of pMap.unmappedOldMechs) {
        if (uMech.keep) {
          mergedMechanics.push(uMech.oldMech);
        }
      }

      mergedParts.push({
        ...pMap.newPart,
        id: partIdToUse, // KEEP OLD ID IF MAPPED
        mechanics: mergedMechanics
      });
    }

    // Append kept old parts
    for (const uPart of unmappedOldParts) {
      if (uPart.keep) {
        mergedParts.push(uPart.oldPart);
      }
    }

    const finalProfile: BossProfile = {
      ...importedProfile,
      id: targetBoss.id, // KEEP OLD ID
      parts: mergedParts
    };

    mergeBossProfile(targetBoss.id, finalProfile);
    onClose();
  };

  const updatePartMapping = (newPartIndex: number, newOldPartId: string | null) => {
    if (!targetBoss) return;
    setPartMappings(prev => {
      const next = [...prev];
      const oldPartIdBefore = next[newPartIndex].oldPartId;
      
      // If we are un-mapping an old part, put it back to unmapped list
      if (oldPartIdBefore) {
        const oldPart = targetBoss.parts.find(p => p.id === oldPartIdBefore);
        if (oldPart) {
          setUnmappedOldParts(up => [...up, { oldPart, keep: false }]);
        }
      }

      // If we are mapping a new old part, remove it from unmapped list
      if (newOldPartId) {
        setUnmappedOldParts(up => up.filter(p => p.oldPart.id !== newOldPartId));
        const oldPart = targetBoss.parts.find(p => p.id === newOldPartId);
        if (oldPart) {
          const { mechMappings, unmappedOldMechs } = initMechMappings(oldPart.mechanics, next[newPartIndex].newPart.mechanics);
          next[newPartIndex] = {
            ...next[newPartIndex],
            oldPartId: newOldPartId,
            mechMappings,
            unmappedOldMechs
          };
        }
      } else {
        next[newPartIndex] = {
          ...next[newPartIndex],
          oldPartId: null,
          mechMappings: next[newPartIndex].newPart.mechanics.map(nm => ({ newMech: nm, oldMechId: null })),
          unmappedOldMechs: []
        };
      }
      return next;
    });
  };

  const updateMechMapping = (partIndex: number, mechIndex: number, newOldMechId: string | null) => {
    if (!targetBoss) return;
    setPartMappings(prev => {
      const next = [...prev];
      const pMap = { ...next[partIndex] };
      const mMaps = [...pMap.mechMappings];
      const uMechs = [...pMap.unmappedOldMechs];
      
      const oldMechIdBefore = mMaps[mechIndex].oldMechId;
      const oldPart = targetBoss.parts.find(p => p.id === pMap.oldPartId);

      if (oldMechIdBefore && oldPart) {
        const oldMech = oldPart.mechanics.find(m => m.id === oldMechIdBefore);
        if (oldMech) {
          uMechs.push({ oldMech, keep: false });
        }
      }

      if (newOldMechId && oldPart) {
        const idx = uMechs.findIndex(um => um.oldMech.id === newOldMechId);
        if (idx !== -1) {
          uMechs.splice(idx, 1);
        }
      }

      mMaps[mechIndex] = { ...mMaps[mechIndex], oldMechId: newOldMechId };
      pMap.mechMappings = mMaps;
      pMap.unmappedOldMechs = uMechs;
      next[partIndex] = pMap;
      return next;
    });
  };

  const renderStep1 = () => (
    <div className="space-y-6">
      <div className="bg-blue-900/30 border border-blue-500/50 p-4 rounded-lg">
        <h4 className="font-bold text-blue-400 mb-2 flex items-center gap-2"><ShieldAlert size={18} /> 导入模式选择</h4>
        <p className="text-sm text-blue-200">
          您正在导入副本 <strong>{importedProfile.name}</strong> (包含 {importedProfile.parts.length} 个阶段)。<br/>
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

  const renderStep2 = () => (
    <div className="space-y-6">
      <div className="bg-slate-800 p-4 rounded-lg border border-slate-700">
        <p className="text-sm text-slate-300">
          请为导入的每个新阶段，选择对应的旧阶段。映射后，系统会进一步让您合并阶段内的机制。<br/>
          <span className="text-blue-400">系统已自动尝试按名称为您匹配。</span>
        </p>
      </div>

      <div className="space-y-3">
        {partMappings.map((pMap, idx) => (
          <div key={pMap.newPart.id} className="flex flex-col md:flex-row items-center gap-3 p-3 bg-slate-800/50 border border-slate-700 rounded">
            <div className="flex-1 font-medium text-emerald-400 w-full md:w-auto">
              [导入阶段] {pMap.newPart.name}
            </div>
            <ArrowRight className="hidden md:block text-slate-500" size={16} />
            <div className="flex-1 w-full md:w-auto">
              <select 
                value={pMap.oldPartId || ''}
                onChange={(e) => updatePartMapping(idx, e.target.value || null)}
                className={`w-full bg-slate-900 border rounded px-3 py-1.5 text-sm ${pMap.oldPartId ? 'border-blue-500 text-blue-300' : 'border-slate-600 text-slate-400'}`}
              >
                <option value="">(不映射，作为全新阶段)</option>
                {pMap.oldPartId && targetBoss?.parts.find(p => p.id === pMap.oldPartId) && (
                  <option value={pMap.oldPartId}>已映射: {targetBoss.parts.find(p => p.id === pMap.oldPartId)!.name}</option>
                )}
                {unmappedOldParts.map(u => (
                  <option key={u.oldPart.id} value={u.oldPart.id}>映射到: {u.oldPart.name}</option>
                ))}
              </select>
            </div>
          </div>
        ))}
      </div>

      {unmappedOldParts.length > 0 && (
        <div className="mt-6 border-t border-slate-700 pt-4">
          <h4 className="text-sm font-bold text-slate-300 mb-3">未被映射的旧阶段</h4>
          <div className="space-y-2">
            {unmappedOldParts.map((u, idx) => (
              <div key={u.oldPart.id} className="flex justify-between items-center bg-slate-900/50 p-2 rounded border border-slate-800">
                <span className="text-sm text-slate-400 line-through decoration-slate-600">{u.oldPart.name}</span>
                <label className="flex items-center gap-2 text-xs">
                  <input 
                    type="checkbox" 
                    checked={u.keep}
                    onChange={(e) => {
                      const next = [...unmappedOldParts];
                      next[idx].keep = e.target.checked;
                      setUnmappedOldParts(next);
                    }}
                  /> 保留该阶段不被删除
                </label>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );

  const renderStep3 = () => {
    const activePMap = partMappings[activePartTabIndex];
    if (!activePMap) return null;

    return (
      <div className="flex flex-col h-full space-y-4">
        <p className="text-sm text-slate-300">
          现在请为每个已映射的阶段，处理内部的机制映射。这能确保旧的历史记录正确归属。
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
              {pMap.oldPartId ? ' (已映射)' : ' (新)'}
            </button>
          ))}
        </div>

        {/* Tab Content */}
        <div className="flex-1 overflow-y-auto pr-2 space-y-4">
          {activePMap.oldPartId ? (
            <div className="space-y-3">
              {activePMap.mechMappings.map((mMap, mIdx) => (
                <div key={mMap.newMech.id} className="flex flex-col md:flex-row items-center gap-3 p-3 bg-slate-800/50 border border-slate-700 rounded">
                  <div className="flex-1 font-medium text-emerald-400 text-sm w-full md:w-auto">
                    [导入] {mMap.newMech.shortName}
                  </div>
                  <ArrowRight className="hidden md:block text-slate-500" size={16} />
                  <div className="flex-1 w-full md:w-auto">
                    <select 
                      value={mMap.oldMechId || ''}
                      onChange={(e) => updateMechMapping(activePartTabIndex, mIdx, e.target.value || null)}
                      className={`w-full bg-slate-900 border rounded px-2 py-1 text-sm ${mMap.oldMechId ? 'border-blue-500 text-blue-300' : 'border-slate-600 text-slate-400'}`}
                    >
                      <option value="">(不映射，新增机制)</option>
                      {mMap.oldMechId && (
                        <option value={mMap.oldMechId}>已映射: {targetBoss?.parts.find(p=>p.id===activePMap.oldPartId)?.mechanics.find(m=>m.id===mMap.oldMechId)?.shortName}</option>
                      )}
                      {activePMap.unmappedOldMechs.map(u => (
                        <option key={u.oldMech.id} value={u.oldMech.id}>映射到: {u.oldMech.shortName}</option>
                      ))}
                    </select>
                  </div>
                </div>
              ))}
              
              {activePMap.unmappedOldMechs.length > 0 && (
                <div className="mt-4 pt-4 border-t border-slate-700">
                  <h4 className="text-xs font-bold text-slate-400 mb-2">未映射的旧机制</h4>
                  <div className="space-y-2">
                    {activePMap.unmappedOldMechs.map((u, idx) => (
                      <div key={u.oldMech.id} className="flex justify-between items-center bg-slate-900/50 px-2 py-1.5 rounded border border-slate-800">
                        <span className="text-sm text-slate-400">{u.oldMech.shortName}</span>
                        <label className="flex items-center gap-2 text-xs">
                          <input 
                            type="checkbox" 
                            checked={u.keep}
                            onChange={(e) => {
                              const next = [...partMappings];
                              next[activePartTabIndex].unmappedOldMechs[idx].keep = e.target.checked;
                              setPartMappings(next);
                            }}
                          /> 保留机制
                        </label>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          ) : (
            <div className="p-8 text-center text-slate-500 italic">
              此为一个全新的阶段，所有机制将作为新增项直接导入，无需映射。
            </div>
          )}
        </div>
      </div>
    );
  };

  return (
    <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
      <div className="bg-slate-900 border border-slate-700 shadow-2xl rounded-xl w-full max-w-3xl flex flex-col max-h-[90vh]">
        {/* Header */}
        <div className="flex justify-between items-center p-4 border-b border-slate-700 bg-slate-800/50 shrink-0">
          <h2 className="text-lg font-bold text-white flex items-center gap-2">
            导入合并助手 - {importedProfile.name}
          </h2>
          <button onClick={onClose} className="text-slate-400 hover:text-white">
            <X size={20} />
          </button>
        </div>

        {/* Content */}
        <div className="p-4 overflow-y-auto flex-1">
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
                  <Save size={16} /> 完成合并
                </button>
              )
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
