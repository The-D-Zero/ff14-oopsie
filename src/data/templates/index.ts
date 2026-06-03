import dsr from './dsr.json';
import fru from './fru.json';
import top from './top.json';
import umad from './umad.json';
import type { BossProfile } from '../../store';

export const builtinTemplates: { id: string; name: string; description: string; data: BossProfile }[] = [
  {
    id: 'dsr',
    name: '绝龙诗战争 (DSR)',
    description: '幻想绝龙诗内置预设',
    data: dsr as unknown as BossProfile,
  },
  {
    id: 'fru',
    name: '绝伊甸 (FRU)',
    description: '绝交响诗伊甸内置预设',
    data: fru as unknown as BossProfile,
  },
  {
    id: 'top',
    name: '绝欧米茄 (TOP)',
    description: '绝欧米茄检验战内置预设',
    data: top as unknown as BossProfile,
  },
  {
    id: 'umad',
    name: '妖星乱舞绝境战 (UMAD)',
    description: '妖星乱舞绝境战内置预设',
    data: umad as unknown as BossProfile,
  }
];
