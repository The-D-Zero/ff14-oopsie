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

const uwu_detailed = {
  id: "uwu_detailed",
  name: "绝神兵 (高精度)",
  parts: [
    createPart("p1", "P1 迦楼罗", [
      ["下行突风1", "下行突风", "死刑"],
      ["大气爆发1", "大气爆发", "团减AOE"],
      ["飞羽阵1", "飞羽阵", "一觉"],
      ["下行突风2", "下行突风", ""],
      ["螺旋气流", "螺旋气流", "月环/钢铁"],
      ["大气爆发2", "大气爆发", ""],
      ["飞羽阵2", "飞羽阵", "二觉"],
      ["下行突风3", "下行突风", ""],
      ["狂暴", "大气爆发", "转场"]
    ]),
    createPart("p2", "P2 伊弗利特", [
      ["地狱之火炎1", "地狱之火炎", "团减"],
      ["火柱", "火柱", "三觉/四觉"],
      ["地狱之火炎2", "地狱之火炎", ""],
      ["四连冲锋", "四连冲锋", "安全区躲避"],
      ["地狱之火炎3", "地狱之火炎", ""],
      ["狂暴", "地狱之火炎", "转场"]
    ]),
    createPart("p3", "P3 泰坦", [
      ["大地之怒1", "大地之怒", "团减"],
      ["冲拳/流沙", "冲拳", "米字冲拳"],
      ["三连桶", "花岗岩牢狱", "引爆三连"],
      ["掀地", "掀地", "单体死刑"],
      ["大地之怒2", "大地之怒", ""],
      ["狂暴", "大地之怒", "转场"]
    ]),
    createPart("p4", "P4 究极神兵", [
      ["魔导核爆", "魔导核爆", "全屏AOE"],
      ["追击的究极", "追击的究极", "运动会一"],
      ["爆击的究极", "爆击的究极", "运动会二"],
      ["乱击的究极", "乱击的究极", "运动会三"],
      ["三蛮神大招", "三蛮神大招", "连环高压团减"],
      ["紫圈连线", "紫圈", "挡线分摊"],
      ["吸桶", "以太聚能", "软狂暴机制"]
    ])
  ]
};

const tea_detailed = {
  id: "tea_detailed",
  name: "绝亚 (高精度)",
  parts: [
    createPart("p1", "P1 活液", [
      ["流体打击1", "流体打击", "死刑"],
      ["水量崩坏", "水牢", "诱导水球"],
      ["流体打击2", "流体打击", ""],
      ["瀑布", "瀑布", "分摊/龙卷风"],
      ["分裂", "分裂", "引水"],
      ["流体打击3", "流体打击", ""],
      ["狂暴", "狂暴", "转场"]
    ]),
    createPart("p2", "P2 双子", [
      ["传水传雷1", "传水雷1", "第一轮分摊"],
      ["结冰", "结冰", "处理火球冰圈"],
      ["传水传雷2", "传水雷2", "第二轮分摊"],
      ["照准", "照准", "地雷大圈"],
      ["传水传雷3", "传水雷3", "第三轮分摊"],
      ["狂暴", "合体", "转场"]
    ]),
    createPart("p3", "P3 本体", [
      ["转场AOE", "转场AOE", "团减"],
      ["时间停止", "一运时停", "找点站位"],
      ["神圣十字", "神圣十字", "高伤AOE"],
      ["时空潜航", "二运潜航", "大球金球引导"],
      ["神圣十字", "神圣十字", ""],
      ["时空断绝", "三运断绝", "麻将数字"],
      ["神圣十字", "神圣十字", ""],
      ["狂暴", "狂暴", "转场"]
    ]),
    createPart("p4", "P4 完美亚历山大", [
      ["确定判决", "光暗判定", "静止/行动"],
      ["未来观测α", "α", "分身判定站位"],
      ["死刑/团伤", "死刑", "减伤"],
      ["未来观测β", "β", "光暗分摊追踪"],
      ["死刑/团伤", "死刑", ""],
      ["圣灵之劫", "大审判", "网格地毯分摊"],
      ["时空牢狱", "时空牢狱", "狂暴软狂暴"]
    ])
  ]
};

const fru_detailed = {
  id: "fru_detailed",
  name: "绝伊甸 (高精度)",
  parts: [
    createPart("p1", "P1 命运破坏者", [
      ["顺劈/平A", "平A", ""],
      ["Powder Mark", "炸弹与分摊", "击退处理"],
      ["Turn of Heavens", "雷火圈旋风", "走位躲避"],
      ["Burnt Strike", "光暗击退", ""],
      ["狂暴", "转场AOE", "雷爆"]
    ]),
    createPart("p2", "P2 希瓦", [
      ["Diamond Dust", "钻石冰尘", "踩塔冰柱"],
      ["Mirror 第一面", "第一面镜", "反射扇形"],
      ["Mirror 第二面", "第二面镜", ""],
      ["Light Triumphant", "光之暴走", "塔与连线"],
      ["狂暴", "狂暴", ""]
    ]),
    createPart("p3", "P3 盖亚", [
      ["Return", "时间回溯", "记忆机制"],
      ["Apocalypse", "末日降临", "光暗射线"],
      ["狂暴", "狂暴", ""]
    ]),
    createPart("p4", "P4 双子", [
      ["Lion & Shiva", "冰火叠加", "双子机制"],
      ["Memory", "回忆接力", "引导AOE"],
      ["狂暴", "狂暴", ""]
    ]),
    createPart("p5", "P5 潘多拉", [
      ["Pandora's Box", "潘多拉之盒", "全屏高伤"],
      ["Final Judgment", "最终审判", "排队分摊"],
      ["狂暴", "狂暴", ""]
    ])
  ]
};

const templates = [
  uwu_detailed,
  tea_detailed,
  fru_detailed
];

templates.forEach(t => {
  fs.writeFileSync(`test/templates/${t.id}.json`, JSON.stringify(t, null, 2));
  console.log(`Generated ${t.id}.json`);
});
