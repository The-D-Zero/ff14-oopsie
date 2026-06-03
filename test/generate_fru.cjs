const fs = require('fs');

const EP_DEFAULT = [
  { id: "ep1", name: "机制处理错误", isDeleted: false },
  { id: "ep2", name: "减伤/团减错误", isDeleted: false },
  { id: "ep3", name: "倒地/减员连带", isDeleted: false }
];

function createMechanic(mId, shortName, officialName, notes) {
  return {
    id: mId,
    shortName,
    officialName,
    startTime: "",
    endTime: "",
    notes,
    exportPresetMapTo: "",
    errorPoints: [...EP_DEFAULT]
  };
}

function createPart(pId, name, mechanicsData) {
  return {
    id: pId,
    name,
    maxDuration: "",
    exportPresetMapTo: "",
    mechanics: mechanicsData.map((m, i) => createMechanic(`m${i+1}`, m[0], m[1], m[2]))
  };
}

const fru_nga_ultimate = {
  id: "fru_nga_ultimate",
  name: "绝伊甸 (MMW纯血版)",
  parts: [
    createPart("p1", "P1 老父亲 桑克瑞德", [
      ["气旋破", "气旋破", "开场八方光波"],
      ["连锁爆印铭刻1", "连锁爆印铭刻", "一仇死刑(换T)"],
      ["乐园绝技", "乐园绝技", "雾龙分摊/分散"],
      ["罪壤堕(雷火线)", "罪壤堕", "四次抓人剑(雷火)"],
      ["光焰圆光1", "光焰圆光", "全屏AOE带DOT"],
      ["连锁爆印铭刻2", "连锁爆印铭刻", "死刑"],
      ["燃烧击(六人塔)", "燃烧击", "雷/火击退踩塔"],
      ["光焰圆光2", "光焰圆光", "狂暴转场"]
    ]),
    createPart("p2", "P2 冰光巫女 希瓦", [
      ["四剑斩", "四剑斩", "双剑死刑(可无敌)"],
      ["钻石星尘", "钻石星尘", "踩塔冰花"],
      ["天降一击", "天降一击", "全屏击退AOE"],
      ["罪壤神圣", "罪壤神圣", "四连分摊"],
      ["连续剑", "闲静/寂静的连续剑", "滑冰前后刀"],
      ["神圣光线", "神圣光线", "直线分摊"],
      ["镜中奇遇", "镜中奇遇", "八方红蓝镜子"],
      ["镰形回旋踢", "镰形回旋踢", "扇形水波引导"],
      ["强放逐1", "强放逐", "1球双分摊/4球分散"],
      ["光之失控", "光之失控", "光之暴走(踩塔连线)"],
      ["强放逐2", "强放逐", "踩塔后分摊/分散"],
      ["光之海啸", "光之海啸", "八方分散"],
      ["绝对零度", "绝对零度", "全屏狂暴"]
    ]),
    createPart("p2.5", "P2.5 光暗水晶", [
      ["光暗水晶", "光暗水晶", "打水晶(引导扇形/黑泥)"],
      ["永久冰晶", "永久冰晶", "解密大水晶"]
    ]),
    createPart("p3", "P3 暗之巫女 盖娅", [
      ["地狱审判", "地狱审判", "血量归1"],
      ["一运(时间压缩·绝)", "时间压缩·绝", "沙漏/分摊分散"],
      ["破盾一击", "破盾一击", "八人分摊"],
      ["脉冲星震波", "脉冲星震波", "全屏AOE"],
      ["黑暗光环", "黑暗光环", "分摊扇形死刑"],
      ["二运(启示)", "启示", "地火/分摊/分散"],
      ["碎灵一击", "碎灵一击", "跳跃分散"],
      ["暗夜舞蹈", "暗夜舞蹈", "最远跳跃与大击退"],
      ["三运(终末)", "终末", "最终机制预留"]
    ]),
    createPart("p4", "P4 光暗巫女", [
      ["地狱审判", "地狱审判", "双子阶段起手"],
      ["记忆回溯", "记忆回溯", "滑冰与击退"],
      ["狂暴", "狂暴", ""]
    ]),
    createPart("p5", "P5 潘多拉", [
      ["潘多拉之盒", "潘多拉之盒", "全屏大伤害"],
      ["失乐园", "失乐园", "终局机制"],
      ["最终审判", "最终审判", "排队连线狂暴"]
    ])
  ]
};

fs.writeFileSync('test/templates/fru_nga_ultimate.json', JSON.stringify(fru_nga_ultimate, null, 2));
console.log('Done fru_nga_ultimate.json');
