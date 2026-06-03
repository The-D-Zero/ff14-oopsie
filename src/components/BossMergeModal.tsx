import { useState, useEffect, useMemo } from 'react';
import type { BossProfile, BossPart, Mechanic, MistakeMigration } from '../store';
import { useAppStore } from '../store';
import { X, ArrowRight, Save, ShieldAlert, CheckCircle2 } from 'lucide-react';
import { VisualMappingBoard } from './VisualMappingBoard';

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
  trashedMechIds: string[];
  mechMappings: MechMapping[];
}

export function BossMergeModal({ importedProfile, onClose, initialTargetBossId }: BossMergeModalProps) {
  const { bossProfiles, mergeBossProfile, importBossProfile } = useAppStore();
  
  const [step, setStep] = useState<1 | 2 | 3>(1);
  const [isNewBoss, setIsNewBoss] = useState<boolean>(!initialTargetBossId);
  const [targetBossId, setTargetBossId] = useState<string>(initialTargetBossId || (bossProfiles[0]?.id ?? ''));

  const [partMappings, setPartMappings] = useState<PartMapping[]>([]);
  const [trashedPartIds, setTrashedPartIds] = useState<string[]>([]);
  const [activePartTabIndex, setActivePartTabIndex] = useState<number>(0);

  const targetBoss = useMemo(() => bossProfiles.find(b => b.id === targetBossId), [bossProfiles, targetBossId]);

  // Step 2 Initialization
  useEffect(() => {
    if (step === 2 && !isNewBoss && targetBoss && partMappings.length === 0) {
      const pMappings: PartMapping[] = [];
      const mappedOldPartIds = new Set<string>();

      for (const np of importedProfile.parts) {
        let matchedOld = targetBoss.parts.find(op => np.exportPresetMapTo && np.exportPresetMapTo.split(',').map(s=>s.trim()).includes(op.name) && !mappedOldPartIds.has(op.id));
        if (!matchedOld) {
          matchedOld = targetBoss.parts.find(op => op.name === np.name && !mappedOldPartIds.has(op.id));
        }
        
        const oldPartIds = matchedOld ? [matchedOld.id] : [];
        if (matchedOld) mappedOldPartIds.add(matchedOld.id);

        pMappings.push({
          newPart: np,
          oldPartIds,
          trashedMechIds: [],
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
            let matchedOlds = oldMechs.filter(om => nm.exportPresetMapTo && nm.exportPresetMapTo.split(',').map(s=>s.trim()).includes(om.shortName) && !mappedOldMechIds.has(om.id));
            if (matchedOlds.length === 0) {
              matchedOlds = oldMechs.filter(om => om.shortName === nm.shortName && !mappedOldMechIds.has(om.id));
            }
            const oldMechIds = matchedOlds.map(om => om.id);
            oldMechIds.forEach(id => mappedOldMechIds.add(id));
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
      let newName = importedProfile.name;
      let counter = 1;
      while (bossProfiles.some(b => b.name === newName)) {
        newName = `${importedProfile.name} (${counter})`;
        counter++;
      }
      const newProfile = { ...importedProfile, name: newName };
      importBossProfile(newProfile);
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
            if (!mappedOldMechIds.has(om.id) && !pMap.trashedMechIds.includes(om.id)) {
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
      if (!mappedOldPartIds.has(op.id) && !trashedPartIds.includes(op.id)) {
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

    const handleMapToRight = (oldPartIds: string[], newPartId: string) => {
      setPartMappings(prev => {
        return prev.map(pm => {
          let newOldPartIds = pm.oldPartIds.filter(id => !oldPartIds.includes(id));
          let changed = pm.oldPartIds.length !== newOldPartIds.length;
          
          if (pm.newPart.id === newPartId) {
            newOldPartIds = [...newOldPartIds, ...oldPartIds];
            changed = true;
          }

          if (changed) {
            return {
              ...pm,
              oldPartIds: newOldPartIds,
              mechMappings: [], // Reset mech mappings because source parts changed
              trashedMechIds: []
            };
          }
          return pm;
        });
      });
      setTrashedPartIds(prev => prev.filter(id => !oldPartIds.includes(id)));
    };

    const handleMapToTrash = (oldPartIds: string[]) => {
      setPartMappings(prev => {
        return prev.map(pm => {
          const newOldPartIds = pm.oldPartIds.filter(id => !oldPartIds.includes(id));
          if (pm.oldPartIds.length !== newOldPartIds.length) {
            return {
              ...pm,
              oldPartIds: newOldPartIds,
              mechMappings: [],
              trashedMechIds: []
            };
          }
          return pm;
        });
      });
      setTrashedPartIds(prev => Array.from(new Set([...prev, ...oldPartIds])));
    };

    const handleUnlinkLeft = (oldPartId: string) => {
      setPartMappings(prev => {
        return prev.map(pm => {
          const newOldPartIds = pm.oldPartIds.filter(id => id !== oldPartId);
          if (pm.oldPartIds.length !== newOldPartIds.length) {
            return {
              ...pm,
              oldPartIds: newOldPartIds,
              mechMappings: [],
              trashedMechIds: []
            };
          }
          return pm;
        });
      });
      setTrashedPartIds(prev => prev.filter(id => id !== oldPartId));
    };

    return (
      <div className="flex flex-col flex-1 min-h-0 space-y-4">
        <p className="text-sm text-slate-300 shrink-0">
          <strong>操作提示：</strong>拖拽左侧的旧阶段连线到右侧新阶段。左侧空白处拖动可<strong>框选多个</strong>。拖动到下方删除区则会丢弃。（未操作的旧阶段将自动追加保留）
        </p>
        <VisualMappingBoard
          leftItems={targetBoss.parts}
          rightItems={partMappings.map(pm => pm.newPart)}
          getLeftId={p => p.id}
          getLeftName={p => p.name}
          getRightId={p => p.id}
          getRightName={p => p.name}
          mappings={boardMappings}
          trashedLeftIds={trashedPartIds}
          onMapToRight={handleMapToRight}
          onMapToTrash={handleMapToTrash}
          onUnlinkLeft={handleUnlinkLeft}
          leftTitle="您的旧阶段"
          rightTitle="导入的新阶段"
        />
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

    const handleMapToRight = (oldMechIds: string[], newMechId: string) => {
      setPartMappings(prev => {
        const next = [...prev];
        const pmap = next[activePartTabIndex];
        for (const mm of pmap.mechMappings) {
          mm.oldMechIds = mm.oldMechIds.filter(id => !oldMechIds.includes(id));
        }
        const targetMm = pmap.mechMappings.find(mm => mm.newMech.id === newMechId);
        if (targetMm) targetMm.oldMechIds.push(...oldMechIds);
        pmap.trashedMechIds = pmap.trashedMechIds.filter(id => !oldMechIds.includes(id));
        return next;
      });
    };

    const handleMapToTrash = (oldMechIds: string[]) => {
      setPartMappings(prev => {
        const next = [...prev];
        const pmap = next[activePartTabIndex];
        for (const mm of pmap.mechMappings) {
          mm.oldMechIds = mm.oldMechIds.filter(id => !oldMechIds.includes(id));
        }
        pmap.trashedMechIds = Array.from(new Set([...pmap.trashedMechIds, ...oldMechIds]));
        return next;
      });
    };

    const handleUnlinkLeft = (oldMechId: string) => {
      setPartMappings(prev => {
        const next = [...prev];
        const pmap = next[activePartTabIndex];
        for (const mm of pmap.mechMappings) {
          mm.oldMechIds = mm.oldMechIds.filter(id => id !== oldMechId);
        }
        pmap.trashedMechIds = pmap.trashedMechIds.filter(id => id !== oldMechId);
        return next;
      });
    };

    return (
      <div className="flex flex-col flex-1 min-h-0 space-y-4">
        <p className="text-sm text-slate-300 shrink-0">
          为每个阶段处理内部的机制映射。拖拽左侧旧机制到右侧即可连线（支持框选）。拖入删除区将彻底丢弃该机制及其错误记录。（未连线的将自动保留）
        </p>

        {/* Tabs */}
        <div className="flex gap-2 overflow-x-auto pb-2 border-b border-slate-700 custom-scrollbar shrink-0">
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
        {oldMechs.length > 0 ? (
          <VisualMappingBoard
            leftItems={oldMechs}
            rightItems={activePMap.newPart.mechanics}
            getLeftId={m => m.id}
            getLeftName={m => m.shortName}
            getRightId={m => m.id}
            getRightName={m => m.shortName}
            mappings={boardMappings}
            trashedLeftIds={activePMap.trashedMechIds}
            onMapToRight={handleMapToRight}
            onMapToTrash={handleMapToTrash}
            onUnlinkLeft={handleUnlinkLeft}
            leftTitle="当前阶段内旧机制"
            rightTitle="导入的新机制"
          />
        ) : (
          <div className="p-8 text-center text-slate-500 italic bg-slate-900 rounded-lg border border-slate-700">
            此为一个全新的阶段，所有机制将作为新增项直接导入，无需映射。
          </div>
        )}
      </div>
    );
  };

  return (
    <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
      <div className="bg-slate-900 border border-slate-700 shadow-2xl rounded-xl w-full max-w-6xl flex flex-col h-[90vh]">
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
        <div className="p-4 flex-1 min-h-0 flex flex-col">
          {step === 1 && <div className="overflow-y-auto custom-scrollbar h-full">{renderStep1()}</div>}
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
