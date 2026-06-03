import { useEffect, useRef } from 'react';
import { useAppStore } from '../store';
import { sendTelemetryEvent } from './telemetry';

export default function TelemetryProvider({ children }: { children: React.ReactNode }) {
  const store = useAppStore();
  const lastSentMistakesCount = useRef(0);

  // 提取聚合数据
  const getAggregatedStats = () => {
    const { mistakes, teams, activeTeamId } = useAppStore.getState();
    if (!activeTeamId) return null;

    const teamMistakes = mistakes.filter(m => m.teamId === activeTeamId);
    if (teamMistakes.length === 0) return null;

    const team = teams.find(t => t.id === activeTeamId);
    if (!team) return null;

    // 找出犯错最多的机制
    const mechanicCounts: Record<string, number> = {};
    teamMistakes.forEach(m => {
      if (m.mechanicId) {
        mechanicCounts[m.mechanicId] = (mechanicCounts[m.mechanicId] || 0) + 1;
      }
    });
    let worstMechanicId = '';
    let maxCount = 0;
    Object.entries(mechanicCounts).forEach(([mechId, count]) => {
      if (count > maxCount) {
        maxCount = count;
        worstMechanicId = mechId;
      }
    });

    return {
      action: 'session_update',
      bossId: team.bossId,
      totalPulls: teamMistakes.length,
      mechanicId: worstMechanicId,
      mistakeCount: maxCount
    };
  };

  // 发送机制 1：页面关闭时发送
  useEffect(() => {
    if (!store.telemetryConsent) return;

    const handleBeforeUnload = () => {
      const stats = getAggregatedStats();
      if (stats) sendTelemetryEvent(stats);
    };

    window.addEventListener('beforeunload', handleBeforeUnload);
    return () => {
      window.removeEventListener('beforeunload', handleBeforeUnload);
    };
  }, [store.telemetryConsent]);

  // 发送机制 2：每累积 50 次错误记录触发一次
  useEffect(() => {
    if (!store.telemetryConsent) return;
    const currentMistakesCount = store.mistakes.length;
    
    if (currentMistakesCount > 0 && (currentMistakesCount - lastSentMistakesCount.current) >= 50) {
      const stats = getAggregatedStats();
      if (stats) {
        sendTelemetryEvent(stats);
        lastSentMistakesCount.current = currentMistakesCount;
      }
    }
  }, [store.mistakes.length, store.telemetryConsent]);

  return <>{children}</>;
}
