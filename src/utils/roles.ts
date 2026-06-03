export const getRoleColorClass = (role?: string) => {
  if (!role) return 'text-slate-400';
  const r = role.toUpperCase();
  
  // Tanks
  if (r === 'MT') return 'text-blue-500';
  if (r === 'ST') return 'text-sky-400';
  
  // Healers
  if (r === 'H1') return 'text-emerald-500';
  if (r === 'H2') return 'text-teal-400';
  
  // DPS
  if (r === 'D1') return 'text-red-500';
  if (r === 'D2') return 'text-orange-500';
  if (r === 'D3') return 'text-amber-400';
  if (r === 'D4') return 'text-purple-400';
  
  // Fallbacks
  if (r.startsWith('T')) return 'text-blue-400';
  if (r.startsWith('H')) return 'text-emerald-400';
  if (r.startsWith('D')) return 'text-red-400';
  
  return 'text-slate-400';
};

const CHART_PALETTE = {
  MT: '#3b82f6', // blue-500
  ST: '#38bdf8', // sky-400
  H1: '#10b981', // emerald-500
  H2: '#2dd4bf', // teal-400
  D1: '#ef4444', // red-500
  D2: '#f97316', // orange-500
  D3: '#fbbf24', // amber-400
  D4: '#c084fc', // purple-400
  other: ['#ec4899', '#8b5cf6', '#06b6d4', '#84cc16', '#f43f5e']
};

export const getRoleChartColor = (role: string | undefined, index: number) => {
  if (!role) return CHART_PALETTE.other[index % CHART_PALETTE.other.length];
  const r = role.toUpperCase();
  
  if (r === 'MT') return CHART_PALETTE.MT;
  if (r === 'ST') return CHART_PALETTE.ST;
  if (r === 'H1') return CHART_PALETTE.H1;
  if (r === 'H2') return CHART_PALETTE.H2;
  if (r === 'D1') return CHART_PALETTE.D1;
  if (r === 'D2') return CHART_PALETTE.D2;
  if (r === 'D3') return CHART_PALETTE.D3;
  if (r === 'D4') return CHART_PALETTE.D4;
  
  // General fallbacks if they just typed "D5" or something
  if (r.startsWith('T')) return CHART_PALETTE.MT;
  if (r.startsWith('H')) return CHART_PALETTE.H1;
  if (r.startsWith('D')) return CHART_PALETTE.D1;
  
  return CHART_PALETTE.other[index % CHART_PALETTE.other.length];
};
