/**
 * 咪来记账 - 图标资源批量生成脚本
 * 使用 sharp 从 SVG buffer 生成 PNG 图标
 */
const sharp = require('sharp');
const fs = require('fs');
const path = require('path');

const BASE = path.resolve(__dirname, '..', 'miniprogram', 'images');
const COLORS = {
  primary: '#FF8C69',
  active: '#FF6B3D',
  inactive: '#C0A0A0',
  white: '#FFFFFF',
  bg: '#FFF8F5',
  text: '#5D4037',
};

// ===== SVG 模板 =====

function pawSvg(color) {
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 81 81">
    <circle cx="30" cy="22" r="10" fill="${color}" opacity="0.8"/>
    <circle cx="50" cy="18" r="11" fill="${color}" opacity="0.8"/>
    <circle cx="70" cy="28" r="9" fill="${color}" opacity="0.8"/>
    <circle cx="26" cy="50" r="10" fill="${color}" opacity="0.6"/>
    <ellipse cx="48" cy="50" rx="22" ry="16" fill="${color}"/>
    ${color !== COLORS.inactive ? '<circle cx="46" cy="46" r="6" fill="#FFE0D0" opacity="0.6"/>' : ''}
  </svg>`;
}

function statsSvg(color) {
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 81 81">
    <circle cx="38" cy="33" r="12" fill="${color}" opacity="0.3"/>
    <polygon points="38,18 48,28 38,38 28,28" fill="${color}" opacity="0.2"/>
    <polygon points="28,48 38,58 38,38 28,28" fill="${color}" opacity="0.2"/>
    <circle cx="46" cy="33" r="5" fill="${color}"/>
    <circle cx="28" cy="48" r="5" fill="${color}" opacity="0.7"/>
    <rect x="30" y="50" width="25" height="4" rx="2" fill="${color}" opacity="0.5"/>
    <rect x="30" y="57" width="18" height="4" rx="2" fill="${color}" opacity="0.5"/>
    <rect x="30" y="64" width="22" height="4" rx="2" fill="${color}" opacity="0.5"/>
    <circle cx="14" cy="24" r="4" fill="#FFD700" opacity="0.5"/>
    <circle cx="68" cy="14" r="4" fill="#FFD700" opacity="0.4"/>
  </svg>`;
}

function recordsSvg(color) {
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 81 81">
    <path d="M25,18 Q40,10 55,18 L55,62 Q40,54 25,62 Z" fill="${color}" opacity="0.15" stroke="${color}" stroke-width="2"/>
    <line x1="30" y1="30" x2="50" y2="28" stroke="${color}" stroke-width="3" stroke-linecap="round"/>
    <line x1="30" y1="40" x2="50" y2="38" stroke="${color}" stroke-width="3" stroke-linecap="round" opacity="0.7"/>
    <line x1="30" y1="50" x2="45" y2="49" stroke="${color}" stroke-width="3" stroke-linecap="round" opacity="0.5"/>
    <circle cx="64" cy="20" r="6" fill="${color}" opacity="0.2"/>
  </svg>`;
}

function profileSvg(color) {
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 81 81">
    <circle cx="40" cy="28" r="16" fill="${color}" opacity="0.25"/>
    <ellipse cx="40" cy="60" rx="24" ry="14" fill="${color}" opacity="0.2"/>
    <polygon points="28,16 36,8 44,14" fill="${color}" opacity="0.15"/>
    <polygon points="52,16 44,8 36,14" fill="${color}" opacity="0.15"/>
    <circle cx="35" cy="26" r="3" fill="${color}"/>
    <circle cx="45" cy="26" r="3" fill="${color}"/>
    <path d="M36,32 Q40,36 44,32" fill="none" stroke="${color}" stroke-width="2" stroke-linecap="round"/>
  </svg>`;
}

// 分类图标 - 简化的图形+动物元素
const categorySvgs = {
  food: (color) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 200">
    <circle cx="100" cy="100" r="90" fill="${color}" opacity="0.12"/>
    <circle cx="100" cy="100" r="70" fill="${color}" opacity="0.1"/>
    <!-- 鱼 -->
    <ellipse cx="100" cy="95" rx="40" ry="22" fill="${color}" opacity="0.8"/>
    <polygon points="60,95 35,75 35,115" fill="${color}" opacity="0.8"/>
    <circle cx="118" cy="88" r="4" fill="white"/>
    <!-- 碗底 -->
    <ellipse cx="100" cy="130" rx="50" ry="12" fill="${color}" opacity="0.3"/>
  </svg>`,

  transport: (color) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 200">
    <circle cx="100" cy="100" r="90" fill="${color}" opacity="0.12"/>
    <!-- 小车 -->
    <rect x="40" y="82" width="110" height="40" rx="14" fill="${color}" opacity="0.8"/>
    <rect x="50" y="62" width="70" height="28" rx="10" fill="${color}" opacity="0.7"/>
    <rect x="60" y="66" width="22" height="18" rx="4" fill="#E8F0FE" opacity="0.8"/>
    <rect x="90" y="66" width="22" height="18" rx="4" fill="#E8F0FE" opacity="0.8"/>
    <circle cx="68" cy="128" r="12" fill="#5D4037"/>
    <circle cx="122" cy="128" r="12" fill="#5D4037"/>
    <circle cx="68" cy="128" r="5" fill="#C0C0C0"/>
    <circle cx="122" cy="128" r="5" fill="#C0C0C0"/>
  </svg>`,

  shopping: (color) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 200">
    <circle cx="100" cy="100" r="90" fill="${color}" opacity="0.12"/>
    <!-- 购物袋 -->
    <path d="M60,60 L50,150 L150,150 L140,60 Z" fill="${color}" opacity="0.8"/>
    <path d="M75,60 Q75,35 100,35 Q125,35 125,60" fill="none" stroke="${color}" stroke-width="8" stroke-linecap="round"/>
    <!-- 猫爪印 -->
    <circle cx="80" cy="110" r="8" fill="white" opacity="0.5"/>
    <circle cx="110" cy="95" r="7" fill="white" opacity="0.4"/>
    <circle cx="120" cy="120" r="6" fill="white" opacity="0.3"/>
  </svg>`,

  entertainment: (color) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 200">
    <circle cx="100" cy="100" r="90" fill="${color}" opacity="0.12"/>
    <!-- 毛线球 -->
    <circle cx="100" cy="105" r="50" fill="${color}" opacity="0.7"/>
    <path d="M70,80 Q100,60 130,80 Q140,100 120,120 Q100,140 80,120 Q60,100 70,80" fill="none" stroke="${color}" stroke-width="4" opacity="0.5"/>
    <path d="M130,80 Q150,60 140,45 Q130,35 120,45" fill="none" stroke="${color}" stroke-width="4" stroke-linecap="round"/>
    <line x1="120" y1="45" x2="110" y2="40" stroke="${color}" stroke-width="3" stroke-linecap="round"/>
  </svg>`,

  housing: (color) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 200">
    <circle cx="100" cy="100" r="90" fill="${color}" opacity="0.12"/>
    <!-- 房子 -->
    <polygon points="100,35 30,90 170,90" fill="${color}" opacity="0.7"/>
    <rect x="50" y="90" width="100" height="70" rx="2" fill="${color}" opacity="0.8"/>
    <rect x="55" y="95" width="90" height="55" rx="2" fill="white" opacity="0.6"/>
    <rect x="125" y="95" width="20" height="55" fill="${color}" opacity="0.3"/>
    <rect x="80" y="120" width="30" height="30" rx="3" fill="${color}" opacity="0.4"/>
    <!-- 烟囱猫耳朵 -->
    <polygon points="100,48 93,38 107,38" fill="${color}" opacity="0.5"/>
    <polygon points="100,48 87,42 93,38" fill="${color}" opacity="0.4"/>
  </svg>`,

  medical: (color) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 200">
    <circle cx="100" cy="100" r="90" fill="${color}" opacity="0.12"/>
    <!-- 十字 -->
    <rect x="80" y="55" width="40" height="90" rx="8" fill="${color}" opacity="0.8"/>
    <rect x="55" y="80" width="90" height="40" rx="8" fill="${color}" opacity="0.8"/>
    <circle cx="100" cy="100" r="15" fill="white" opacity="0.6"/>
    <!-- 猫耳 -->
    <polygon points="70,55 60,30 80,42" fill="${color}" opacity="0.3"/>
    <polygon points="130,55 140,30 120,42" fill="${color}" opacity="0.3"/>
  </svg>`,

  education: (color) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 200">
    <circle cx="100" cy="100" r="90" fill="${color}" opacity="0.12"/>
    <!-- 书本 -->
    <rect x="50" y="70" width="100" height="70" rx="4" fill="${color}" opacity="0.8"/>
    <line x1="100" y1="70" x2="100" y2="140" stroke="white" stroke-width="3" opacity="0.5"/>
    <rect x="55" y="78" width="40" height="4" rx="2" fill="white" opacity="0.4"/>
    <rect x="105" y="78" width="40" height="4" rx="2" fill="white" opacity="0.4"/>
    <rect x="55" y="90" width="40" height="3" rx="2" fill="white" opacity="0.3"/>
    <rect x="105" y="90" width="40" height="3" rx="2" fill="white" opacity="0.3"/>
    <rect x="55" y="99" width="40" height="3" rx="2" fill="white" opacity="0.3"/>
    <!-- 猫耳书签 -->
    <polygon points="100,62 93,50 107,50" fill="${color}" opacity="0.6"/>
  </svg>`,

  pets: (color) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 200">
    <circle cx="100" cy="100" r="90" fill="${color}" opacity="0.12"/>
    <!-- 猫脸 -->
    <circle cx="100" cy="105" r="55" fill="${color}" opacity="0.7"/>
    <polygon points="60,70 48,38 72,52" fill="${color}" opacity="0.6"/>
    <polygon points="140,70 152,38 128,52" fill="${color}" opacity="0.6"/>
    <circle cx="78" cy="95" r="10" fill="white"/>
    <circle cx="122" cy="95" r="10" fill="white"/>
    <circle cx="80" cy="93" r="5" fill="#5D4037"/>
    <circle cx="124" cy="93" r="5" fill="#5D4037"/>
    <ellipse cx="100" cy="112" rx="6" ry="4" fill="#FFB6C1"/>
    <path d="M92,118 Q100,125 108,118" fill="none" stroke="#5D4037" stroke-width="3" stroke-linecap="round"/>
    <!-- 小鱼 -->
    <ellipse cx="155" cy="70" rx="15" ry="8" fill="white" opacity="0.7"/>
    <polygon points="170,70 182,60 182,80" fill="white" opacity="0.5"/>
  </svg>`,

  other: (color) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 200">
    <circle cx="100" cy="100" r="90" fill="${color}" opacity="0.12"/>
    <circle cx="80" cy="85" r="10" fill="${color}" opacity="0.6"/>
    <circle cx="120" cy="85" r="10" fill="${color}" opacity="0.6"/>
    <circle cx="100" cy="120" r="10" fill="${color}" opacity="0.6"/>
    <path d="M80,85 Q100,75 120,85" fill="none" stroke="${color}" stroke-width="5" opacity="0.5"/>
    <path d="M85,92 Q100,105 115,92" fill="none" stroke="${color}" stroke-width="5" opacity="0.4"/>
  </svg>`,
};

// 猫咪表情
const mascotSvgs = {
  happy: () => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 200">
    <circle cx="100" cy="100" r="90" fill="#FF8C69" opacity="0.15"/>
    <circle cx="100" cy="105" r="60" fill="#FF8C69" opacity="0.5"/>
    <polygon points="55,70 38,32 72,50" fill="#FF8C69" opacity="0.5"/>
    <polygon points="145,70 162,32 128,50" fill="#FF8C69" opacity="0.5"/>
    <circle cx="75" cy="95" r="11" fill="white"/>
    <circle cx="125" cy="95" r="11" fill="white"/>
    <circle cx="78" cy="93" r="6" fill="#5D4037"/>
    <circle cx="128" cy="93" r="6" fill="#5D4037"/>
    <circle cx="78" cy="90" r="2" fill="white"/>
    <circle cx="128" cy="90" r="2" fill="white"/>
    <ellipse cx="100" cy="110" rx="7" ry="5" fill="#FFB6C1"/>
    <path d="M85,120 Q100,135 115,120" fill="none" stroke="#5D4037" stroke-width="4" stroke-linecap="round"/>
    <circle cx="160" cy="60" r="12" fill="#FFD700" opacity="0.3"/>
  </svg>`,

  thinking: () => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 200">
    <circle cx="100" cy="100" r="90" fill="#FFA726" opacity="0.12"/>
    <circle cx="100" cy="105" r="60" fill="#FFA726" opacity="0.45"/>
    <polygon points="55,70 40,35 70,55" fill="#FFA726" opacity="0.45"/>
    <polygon points="145,70 138,32 120,50" fill="#FFA726" opacity="0.45"/>
    <circle cx="78" cy="95" r="10" fill="white"/>
    <circle cx="122" cy="95" r="10" fill="white"/>
    <circle cx="80" cy="94" r="5" fill="#5D4037"/>
    <circle cx="120" cy="94" r="5" fill="#5D4037"/>
    <circle cx="60" cy="85" r="4" fill="#FFD700" opacity="0.4"/>
    <circle cx="52" cy="78" r="3" fill="#FFD700" opacity="0.3"/>
    <ellipse cx="100" cy="112" rx="5" ry="3" fill="#FFB6C1"/>
    <path d="M92,125 Q100,118 108,125" fill="none" stroke="#5D4037" stroke-width="3" stroke-linecap="round"/>
  </svg>`,

  surprised: () => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 200">
    <circle cx="100" cy="100" r="90" fill="#AB47BC" opacity="0.12"/>
    <circle cx="100" cy="105" r="60" fill="#AB47BC" opacity="0.45"/>
    <polygon points="55,70 35,30 72,48" fill="#AB47BC" opacity="0.5"/>
    <polygon points="145,70 165,30 128,48" fill="#AB47BC" opacity="0.5"/>
    <circle cx="78" cy="95" r="14" fill="white"/>
    <circle cx="122" cy="95" r="14" fill="white"/>
    <circle cx="80" cy="95" r="7" fill="#5D4037"/>
    <circle cx="124" cy="95" r="7" fill="#5D4037"/>
    <circle cx="82" cy="92" r="3" fill="white"/>
    <circle cx="126" cy="92" r="3" fill="white"/>
    <ellipse cx="100" cy="112" rx="5" ry="4" fill="#FFB6C1"/>
    <circle cx="100" cy="125" r="12" fill="#5D4037"/>
    <circle cx="100" cy="125" r="7" fill="#FF8C69" opacity="0.5"/>
  </svg>`,

  sleeping: () => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 200">
    <circle cx="100" cy="100" r="90" fill="#78909C" opacity="0.1"/>
    <circle cx="100" cy="105" r="60" fill="#78909C" opacity="0.4"/>
    <polygon points="55,70 38,35 68,50" fill="#78909C" opacity="0.35"/>
    <polygon points="145,70 162,35 132,50" fill="#78909C" opacity="0.35"/>
    <path d="M75,95 Q85,88 95,95" fill="none" stroke="#5D4037" stroke-width="4" stroke-linecap="round"/>
    <path d="M105,95 Q115,88 125,95" fill="none" stroke="#5D4037" stroke-width="4" stroke-linecap="round"/>
    <ellipse cx="100" cy="110" rx="5" ry="3" fill="#FFB6C1"/>
    <ellipse cx="100" cy="122" rx="12" ry="8" fill="#5D4037" opacity="0.5"/>
    <text x="70" y="45" font-size="20" opacity="0.5">💤</text>
  </svg>`,

  proud: () => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 200">
    <circle cx="100" cy="100" r="90" fill="#66BB6A" opacity="0.12"/>
    <circle cx="100" cy="105" r="60" fill="#66BB6A" opacity="0.45"/>
    <polygon points="55,70 35,35 70,48" fill="#66BB6A" opacity="0.5"/>
    <polygon points="145,70 165,35 130,48" fill="#66BB6A" opacity="0.5"/>
    <circle cx="78" cy="95" r="10" fill="white"/>
    <circle cx="122" cy="95" r="10" fill="white"/>
    <circle cx="80" cy="93" r="5" fill="#5D4037"/>
    <circle cx="124" cy="93" r="5" fill="#5D4037"/>
    <ellipse cx="100" cy="111" rx="6" ry="4" fill="#FFB6C1"/>
    <path d="M88,120 Q100,112 112,120" fill="none" stroke="#5D4037" stroke-width="4" stroke-linecap="round"/>
    <circle cx="60" cy="55" r="10" fill="#FFD700" opacity="0.5"/>
    <text x="50" y="60" font-size="16" fill="#FFD700">⭐</text>
  </svg>`,

  worried: () => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 200">
    <circle cx="100" cy="100" r="90" fill="#EF5350" opacity="0.1"/>
    <circle cx="100" cy="105" r="60" fill="#EF5350" opacity="0.4"/>
    <polygon points="55,70 40,35 70,50" fill="#EF5350" opacity="0.4"/>
    <polygon points="145,70 142,33 125,48" fill="#EF5350" opacity="0.4"/>
    <circle cx="78" cy="97" r="10" fill="white"/>
    <circle cx="122" cy="97" r="10" fill="white"/>
    <circle cx="80" cy="98" r="5" fill="#5D4037"/>
    <circle cx="124" cy="98" r="5" fill="#5D4037"/>
    <ellipse cx="100" cy="113" rx="5" ry="3" fill="#FFB6C1"/>
    <path d="M92,125 Q100,118 108,125" fill="none" stroke="#5D4037" stroke-width="3" stroke-linecap="round"/>
    <text x="130" y="140" font-size="14" opacity="0.6">💧</text>
  </svg>`,
};

// 生成函数
async function generateSvgToPng(svgContent, outputPath, size) {
  const dir = path.dirname(outputPath);
  if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
  await sharp(Buffer.from(svgContent))
    .resize(size || 200, size || 200)
    .png()
    .toFile(outputPath);
}

// ===== 主函数 =====
async function generateAll() {
  console.log('🐱 开始生成咪来记账图标资源...\n');

  // --- TabBar 图标 (81x81) ---
  console.log('📱 生成 TabBar 图标...');
  const tabbarDir = path.join(BASE, 'tabbar');
  const tabs = [
    { name: 'accounting', svg: pawSvg, activeSvg: (c) => pawSvg(c) },
    { name: 'statistics', svg: statsSvg },
    { name: 'records', svg: recordsSvg },
    { name: 'profile', svg: profileSvg },
  ];
  for (const tab of tabs) {
    await generateSvgToPng(tab.svg(COLORS.inactive), path.join(tabbarDir, `${tab.name}.png`), 81);
    await generateSvgToPng(tab.svg(COLORS.active), path.join(tabbarDir, `${tab.name}-active.png`), 81);
    console.log(`  ✅ ${tab.name}.png / ${tab.name}-active.png`);
  }

  // --- 分类图标 (200x200) ---
  console.log('\n🏷️ 生成分类图标...');
  const catDir = path.join(BASE, 'categories');
  for (const [name, svgFn] of Object.entries(categorySvgs)) {
    const color = COLORS[`${name}Color`] || (() => {
      const map = { food: '#FF8C69', transport: '#42A5F5', shopping: '#AB47BC',
        entertainment: '#FFA726', housing: '#78909C', medical: '#EF5350',
        education: '#66BB6A', pets: '#EC407A', other: '#BDBDBD' };
      return map[name] || '#BDBDBD';
    })();
    await generateSvgToPng(svgFn(color), path.join(catDir, `${name}.png`), 200);
    console.log(`  ✅ ${name}.png`);
  }

  // --- 猫咪表情 (200x200) ---
  console.log('\n😺 生成猫咪表情...');
  const mascotDir = path.join(BASE, 'mascot');
  for (const [name, svgFn] of Object.entries(mascotSvgs)) {
    await generateSvgToPng(svgFn(), path.join(mascotDir, `${name}.png`), 200);
    console.log(`  ✅ ${name}.png`);
  }

  // --- 装饰元素 ---
  console.log('\n🎨 生成装饰元素...');
  const decoDir = path.join(BASE, 'decorations');
  // 猫爪印
  await generateSvgToPng(pawSvg('#FF8C69'), path.join(decoDir, 'paw-print.png'), 100);
  // 空状态猫咪
  const emptySvg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 400">
    <circle cx="200" cy="200" r="150" fill="#FFF0EC"/>
    <circle cx="200" cy="210" r="90" fill="#FF8C69" opacity="0.3"/>
    <polygon points="120,150 90,80 150,120" fill="#FF8C69" opacity="0.3"/>
    <polygon points="280,150 310,80 250,120" fill="#FF8C69" opacity="0.3"/>
    <circle cx="155" cy="200" r="16" fill="white"/>
    <circle cx="245" cy="200" r="16" fill="white"/>
    <circle cx="160" cy="198" r="8" fill="#5D4037"/>
    <circle cx="250" cy="198" r="8" fill="#5D4037"/>
    <ellipse cx="200" cy="225" rx="8" ry="5" fill="#FFB6C1"/>
    <path d="M185,235 Q200,220 215,235" fill="none" stroke="#5D4037" stroke-width="5" stroke-linecap="round"/>
    <text x="60" y="330" font-size="22" fill="#BCAAA4" font-weight="500">喵~还没有数据哦</text>
    <circle cx="80" cy="70" r="10" fill="#FFD700" opacity="0.3"/>
    <circle cx="320" cy="90" r="8" fill="#FFD700" opacity="0.25"/>
  </svg>`;
  await generateSvgToPng(emptySvg, path.join(decoDir, 'empty-state.png'), 400);
  // 猫爪背景
  const bgPawsSvg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 200">
    ${[0,1,2,3,4].map(i => `<g transform="translate(${70+i*75}, 100) rotate(${15*i})" opacity="0.08">
      <circle cx="0" cy="-12" r="8" fill="#FF8C69"/><circle cx="14" cy="-14" r="9" fill="#FF8C69"/>
      <circle cx="28" cy="-8" r="7" fill="#FF8C69"/><circle cx="-8" cy="8" r="8" fill="#FF8C69"/>
      <ellipse cx="12" cy="12" rx="20" ry="14" fill="#FF8C69"/>
    </g>`).join('')}
  </svg>`;
  await generateSvgToPng(bgPawsSvg, path.join(decoDir, 'bg-paws.png'), 400);
  console.log('  ✅ paw-print.png, empty-state.png, bg-paws.png');

  // --- 通用图标 ---
  console.log('\n🔧 生成通用图标...');
  const commonDir = path.join(BASE, 'common');
  // 默认头像
  const avatarSvg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 200">
    <circle cx="100" cy="100" r="95" fill="#FFF0EC"/>
    <circle cx="100" cy="105" r="55" fill="#FF8C69" opacity="0.5"/>
    <polygon points="60,70 45,38 75,52" fill="#FF8C69" opacity="0.45"/>
    <polygon points="140,70 155,38 125,52" fill="#FF8C69" opacity="0.45"/>
    <circle cx="78" cy="98" r="9" fill="white"/>
    <circle cx="122" cy="98" r="9" fill="white"/>
    <circle cx="80" cy="96" r="5" fill="#5D4037"/>
    <circle cx="124" cy="96" r="5" fill="#5D4037"/>
    <ellipse cx="100" cy="112" rx="6" ry="4" fill="#FFB6C1"/>
    <path d="M90,118 Q100,126 110,118" fill="none" stroke="#5D4037" stroke-width="3" stroke-linecap="round"/>
  </svg>`;
  await generateSvgToPng(avatarSvg, path.join(commonDir, 'default-avatar.png'), 200);

  // 语音按钮
  const voiceSvg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100">
    <rect x="38" y="25" width="24" height="40" rx="12" fill="#FF8C69"/>
    <path d="M20,55 Q50,85 80,55" fill="none" stroke="#FF8C69" stroke-width="6" stroke-linecap="round"/>
    <path d="M10,65 Q50,100 90,65" fill="none" stroke="#FF8C69" stroke-width="5" stroke-linecap="round" opacity="0.5"/>
  </svg>`;
  await generateSvgToPng(voiceSvg, path.join(commonDir, 'voice-record.png'), 100);

  const voiceRecSvg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100">
    <rect x="38" y="25" width="24" height="40" rx="12" fill="#FF6B3D"/>
    <path d="M20,55 Q50,85 80,55" fill="none" stroke="#FF6B3D" stroke-width="6" stroke-linecap="round">
      <animate attributeName="stroke-opacity" values="1;0.3;1" dur="1s" repeatCount="indefinite"/>
    </path>
    <path d="M10,65 Q50,100 90,65" fill="none" stroke="#FF6B3D" stroke-width="5" stroke-linecap="round" opacity="0.5"/>
  </svg>`;
  await generateSvgToPng(voiceRecSvg, path.join(commonDir, 'voice-recording.png'), 100);

  console.log('  ✅ default-avatar.png, voice-record.png, voice-recording.png');
  console.log('\n🎉 所有图标生成完毕！共 ' + (4*2 + 9 + 6 + 3 + 3) + ' 个文件');
}

generateAll().catch(err => { console.error('生成失败:', err); process.exit(1); });