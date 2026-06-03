export const getRoleColorClass = (role?: string) => {
  if (!role) return 'text-slate-400';
  const r = role.toUpperCase();
  if (r === 'MT' || r === 'ST') return 'text-blue-400';
  if (r === 'H1' || r === 'H2') return 'text-emerald-400';
  if (r.startsWith('D')) return 'text-red-400';
  return 'text-slate-400';
};

const ROLE_COLORS_PALETTE = {
  blue: ['#3b82f6', '#60a5fa', '#93c5fd', '#bfdbfe'],
  green: ['#10b981', '#34d399', '#6ee7b7', '#a7f3d0'],
  red: ['#ef4444', '#f87171', '#fca5a5', '#fecaca'],
  other: ['#8b5cf6', '#a855f7', '#c084fc', '#d8b4fe', '#f59e0b', '#fbbf24', '#fcd34d']
};

export const getRoleChartColor = (role: string | undefined, index: number) => {
  if (!role) return ROLE_COLORS_PALETTE.other[index % ROLE_COLORS_PALETTE.other.length];
  const r = role.toUpperCase();
  if (r === 'MT') return ROLE_COLORS_PALETTE.blue[0];
  if (r === 'ST') return ROLE_COLORS_PALETTE.blue[1];
  if (r === 'H1') return ROLE_COLORS_PALETTE.green[0];
  if (r === 'H2') return ROLE_COLORS_PALETTE.green[1];
  if (r === 'D1') return ROLE_COLORS_PALETTE.red[0];
  if (r === 'D2') return ROLE_COLORS_PALETTE.red[1];
  if (r === 'D3') return ROLE_COLORS_PALETTE.red[2];
  if (r === 'D4') return ROLE_COLORS_PALETTE.red[3];
  
  if (r.startsWith('D')) return ROLE_COLORS_PALETTE.red[index % ROLE_COLORS_PALETTE.red.length];
  if (r.startsWith('H')) return ROLE_COLORS_PALETTE.green[index % ROLE_COLORS_PALETTE.green.length];
  if (r.startsWith('T')) return ROLE_COLORS_PALETTE.blue[index % ROLE_COLORS_PALETTE.blue.length];
  return ROLE_COLORS_PALETTE.other[index % ROLE_COLORS_PALETTE.other.length];
};
