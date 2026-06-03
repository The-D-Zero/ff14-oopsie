import { useState, useEffect } from 'react';
import { useAppStore } from '../store';
import { Settings as SettingsIcon, Save, Upload, AlertTriangle, Trash2, Activity, CheckCircle2 } from 'lucide-react';
import JSZip from 'jszip';

export default function Settings() {
  const store = useAppStore();
  const [importStr, setImportStr] = useState('');
  const [importStatus, setImportStatus] = useState('');
  
  const [localConsent, setLocalConsent] = useState(store.telemetryConsent);
  const [isSaved, setIsSaved] = useState(false);

  useEffect(() => {
    setLocalConsent(store.telemetryConsent);
  }, [store.telemetryConsent]);

  const handleSaveTelemetry = () => {
    store.setTelemetryConsent(localConsent);
    setIsSaved(true);
    setTimeout(() => {
      setIsSaved(false);
    }, 5000);
  };

  const handleExport = async (format: 'json' | 'zip') => {
    const data = {
      bossProfiles: store.bossProfiles,
      teams: store.teams,
      activeTeamId: store.activeTeamId,
      mistakes: store.mistakes,
      progress: store.progress
    };
    const jsonStr = JSON.stringify(data, null, 2);
    
    if (format === 'zip') {
      const zip = new JSZip();
      zip.file(`ff14oopsie_full_backup_${new Date().toISOString().split('T')[0]}.json`, jsonStr);
      const blob = await zip.generateAsync({ type: 'blob' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `ff14oopsie_full_backup_${new Date().toISOString().split('T')[0]}.zip`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
    } else {
      const blob = new Blob([jsonStr], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `ff14oopsie_full_backup_${new Date().toISOString().split('T')[0]}.json`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
    }
  };

  const processImportData = (jsonStr: string) => {
    try {
      const data = JSON.parse(jsonStr);
      if (data.bossProfiles && data.teams && data.mistakes) {
        if (confirm('警告：此操作将覆盖您当前的全部数据，且不可逆！确定要继续吗？')) {
          store.importData(data);
          setImportStatus('✅ 数据恢复成功！');
          setImportStr('');
        }
      } else {
        setImportStatus('❌ 无效的备份文件格式。');
      }
    } catch (e) {
      setImportStatus('❌ 解析失败，请检查文本是否为有效的 JSON。');
    }
  };

  const handleImportText = () => {
    processImportData(importStr);
  };

  const handleImportFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    try {
      let jsonStr = '';
      if (file.name.endsWith('.zip')) {
        const zip = new JSZip();
        const loadedZip = await zip.loadAsync(file);
        const jsonFile = Object.values(loadedZip.files).find(f => f.name.endsWith('.json') && !f.dir);
        if (!jsonFile) {
          setImportStatus('❌ 压缩包内未找到 .json 格式的备份文件！');
          e.target.value = '';
          return;
        }
        jsonStr = await jsonFile.async('string');
      } else {
        jsonStr = await file.text();
      }
      processImportData(jsonStr);
    } catch (err) {
      console.error(err);
      setImportStatus('❌ 文件解析失败！请检查文件格式。');
    }
    e.target.value = '';
  };

  const handleClear = () => {
    if (confirm('危险操作：这将清空应用内的所有数据并重置为空白状态。确定吗？')) {
      if (confirm('最后一次确认，是否彻底清空？')) {
        store.clearAllData();
        setImportStatus('🗑️ 数据已清空。');
      }
    }
  };

  return (
    <div className="flex flex-col h-full bg-slate-900 gap-6">
      <div className="flex items-center gap-2 mb-2">
        <SettingsIcon className="text-blue-400" size={24} />
        <h1 className="text-2xl font-bold text-white">系统设置</h1>
      </div>

      <div className="bg-slate-800 border border-slate-700 rounded-xl p-6 shadow-sm flex flex-col gap-4">
        <div className="flex items-center gap-2 text-blue-400 font-bold mb-2">
          <Activity size={20} /> 统计与遥测 <span className="text-sm text-slate-400 font-normal">(不勾选也可正常使用)</span>
        </div>
        <p className="text-sm text-slate-400 mb-2">
          遥测数据将帮助我们优化应用。这些数据仅用于在 NGA 等平台发表相关副本的宏观犯错率分析贴。
          我们<strong>绝对不会</strong>收集任何用户 ID、队伍名称或团灭备注。
        </p>
        <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
          <label className="flex items-center gap-3 cursor-pointer">
            <input 
              type="checkbox" 
              checked={localConsent}
              onChange={e => setLocalConsent(e.target.checked)}
              className="w-5 h-5 rounded bg-slate-900 border-slate-600 text-blue-500 focus:ring-blue-500/50"
            />
            <span className="text-sm font-medium text-white select-none">
              允许匿名发送宏观统计数据
            </span>
          </label>
          <button 
            onClick={handleSaveTelemetry}
            className={`px-6 py-2 rounded-lg font-medium flex items-center justify-center gap-2 transition-colors ${isSaved ? 'bg-emerald-600 text-white' : 'bg-blue-600 hover:bg-blue-500 text-white'}`}
          >
            {isSaved ? (
              <><CheckCircle2 size={18} /> 已保存</>
            ) : (
              <><Save size={18} /> 保存更改</>
            )}
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="bg-slate-800 border border-slate-700 rounded-xl p-6 shadow-sm flex flex-col gap-4">
          <div className="flex items-center gap-2 text-emerald-400 font-bold mb-2">
            <Save size={20} /> 数据备份与导出
          </div>
          <p className="text-sm text-slate-400 mb-4">
            将当前系统中所有的副本模板、队伍信息以及犯错记录全量导出为 JSON 或 ZIP 文件。建议您定期备份。
          </p>
          <div className="flex flex-col gap-2">
            <button 
              onClick={() => handleExport('zip')}
              className="w-full bg-emerald-600 hover:bg-emerald-500 text-white rounded-lg py-3 flex items-center justify-center gap-2 font-medium transition-colors"
            >
              <Save size={18} /> 导出全量备份 (.zip)
            </button>
            <button 
              onClick={() => handleExport('json')}
              className="w-full bg-slate-700 hover:bg-slate-600 text-white rounded-lg py-2 flex items-center justify-center gap-2 text-sm font-medium transition-colors"
            >
              仅导出为 .json 文件
            </button>
          </div>
        </div>

        <div className="bg-slate-800 border border-slate-700 rounded-xl p-6 shadow-sm flex flex-col gap-4">
          <div className="flex items-center gap-2 text-yellow-500 font-bold mb-2">
            <Upload size={20} /> 数据恢复与导入
          </div>
          <p className="text-sm text-slate-400 mb-2">
            您可以直接上传备份的 .zip 或 .json 文件，也可以将内容粘贴在下方。
          </p>
          
          <label className="w-full bg-slate-700 hover:bg-slate-600 text-white rounded-lg py-3 flex items-center justify-center gap-2 font-medium transition-colors cursor-pointer mb-2">
            <Upload size={18} /> 选择备份文件 (.zip / .json)
            <input type="file" accept=".json,.zip" onChange={handleImportFile} className="hidden" />
          </label>

          <div className="flex items-center gap-4 text-slate-500 text-sm py-2">
            <div className="flex-1 h-px bg-slate-700"></div>
            <span>或者粘贴文本</span>
            <div className="flex-1 h-px bg-slate-700"></div>
          </div>

          <textarea 
            value={importStr}
            onChange={e => setImportStr(e.target.value)}
            className="w-full h-32 bg-slate-900 border border-slate-600 rounded text-sm text-white p-3 font-mono focus:border-blue-500 focus:outline-none"
            placeholder="粘贴 JSON 数据..."
          ></textarea>
          <button 
            onClick={handleImportText}
            disabled={!importStr.trim()}
            className="w-full bg-yellow-600 hover:bg-yellow-500 disabled:bg-slate-700 disabled:text-slate-500 text-white rounded-lg py-3 flex items-center justify-center gap-2 font-medium transition-colors"
          >
            <Upload size={18} /> 确认粘贴导入
          </button>
          {importStatus && <p className="text-sm text-center font-medium mt-2 text-white">{importStatus}</p>}
        </div>
      </div>

      <div className="bg-slate-800 border border-red-900/30 rounded-xl p-6 shadow-sm flex flex-col gap-4 mt-auto">
        <div className="flex items-center gap-2 text-red-500 font-bold mb-2">
          <AlertTriangle size={20} /> 危险区域
        </div>
        <p className="text-sm text-slate-400 mb-4">
          执行此操作将彻底清除浏览器/数据库中所有与 FF14 Oopsie 相关的数据。
        </p>
        <button 
          onClick={handleClear}
          className="w-full md:w-auto bg-red-900/50 hover:bg-red-800 text-red-200 border border-red-700 rounded-lg py-3 px-6 flex items-center justify-center gap-2 font-medium transition-colors"
        >
          <Trash2 size={18} /> 彻底清空所有数据
        </button>
      </div>
    </div>
  );
}
