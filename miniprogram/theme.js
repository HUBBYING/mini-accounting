/**
 * 咪来记账 - 猫咪主题常量定义
 * 全局主题色彩、字体大小、间距、猫咪语录
 */

const Theme = {
  // 猫咪配色方案
  colors: {
    primary: '#FF8C69',        // 暖橙色 - 主色调
    primaryDark: '#E6735A',    // 深橙色 - 按钮按下态
    primaryLight: '#FFAB91',   // 浅橙色 - 强调背景
    secondary: '#FFB6C1',      // 粉色 - 辅助色
    secondaryLight: '#FFE4E1', // 浅粉色 - 卡片背景
    background: '#FFF8F5',     // 奶白色 - 全局背景
    cardBg: '#FFFFFF',         // 纯白 - 卡片背景
    accent: '#FFD700',         // 金色 - 高亮/成就
    textPrimary: '#5D4037',    // 深棕 - 正文
    textSecondary: '#8D6E63',  // 中棕 - 次要文字
    textHint: '#BCAAA4',       // 浅棕 - 提示文字
    success: '#66BB6A',        // 绿色 - 成功/鼓励
    warning: '#FFA726',        // 橙色 - 警告
    danger: '#EF5350',         // 红色 - 超支/危险
    tabBarColor: '#C0A0A0',    // tabBar未选中
    tabBarSelected: '#FF8C69', // tabBar选中
    navBarBg: '#FF8C69',       // 导航栏背景
    navBarText: '#FFFFFF',     // 导航栏文字
    divider: '#F0E0D6',        // 分割线
    shadow: 'rgba(255, 140, 105, 0.15)' // 猫咪色阴影
  },

  // 分类颜色映射
  categoryColors: {
    '餐饮': '#FF8C69',
    '交通': '#42A5F5',
    '购物': '#AB47BC',
    '娱乐': '#FFA726',
    '住房': '#78909C',
    '医疗': '#EF5350',
    '教育': '#66BB6A',
    '宠物': '#EC407A',
    '其他': '#BDBDBD'
  },

  // 字体大小
  fontSize: {
    xs: '20rpx',
    sm: '24rpx',
    md: '28rpx',
    lg: '32rpx',
    xl: '36rpx',
    xxl: '44rpx',
    xxxl: '56rpx'
  },

  // 间距
  spacing: {
    xs: '8rpx',
    sm: '16rpx',
    md: '24rpx',
    lg: '32rpx',
    xl: '48rpx',
    xxl: '64rpx'
  },

  // 圆角
  radius: {
    sm: '8rpx',
    md: '16rpx',
    lg: '24rpx',
    xl: '32rpx',
    round: '50%'
  },

  // 阴影
  shadow: {
    sm: '0 2rpx 8rpx rgba(255, 140, 105, 0.1)',
    md: '0 4rpx 16rpx rgba(255, 140, 105, 0.15)',
    lg: '0 8rpx 32rpx rgba(255, 140, 105, 0.2)'
  },

  // 猫咪等级系统
  catLevels: [
    { level: 1, title: '小奶猫', minRecords: 0, emoji: '🐱', perk: '基础记账' },
    { level: 2, title: '幼猫', minRecords: 10, emoji: '😺', perk: '自定义分类' },
    { level: 3, title: '家猫', minRecords: 50, emoji: '😸', perk: '数据导出' },
    { level: 4, title: '聪明猫', minRecords: 100, emoji: '😼', perk: 'AI消费建议' },
    { level: 5, title: '招财猫', minRecords: 200, emoji: '🙀', perk: '高级图表' },
    { level: 6, title: '猫管家', minRecords: 365, emoji: '😻', perk: '年度报告' },
    { level: 7, title: '猫财神', minRecords: 500, emoji: '🤑', perk: '全部功能+专属徽章' }
  ],

  // 猫咪鼓励语录池（记账成功后随机选取）
  encouragements: [
    '喵~记账成功！今天也是精打细算的小猫咪呢！🐱',
    '喵呜~已记下这笔消费，猫咪管家为您守护钱包！💰',
    '喵~收到！每一笔都记下来，离财务自由的小鱼干又近了一步！🐟',
    '喵嘿嘿~记好啦！猫咪觉得您今天的花销很合理呢~',
    '喵嗷~记账完成！坚持记账的您比猫咪还可爱！',
    '喵~已记录！小猫咪提醒您：理性消费，才能买更多小鱼干哦~',
    '呜喵~记账成功啦！看着账单越来越清晰，猫咪好开心！',
    '喵~太棒了！您已经是一位优秀的记账小能手了！🌟',
    '喵咪~又记下一笔！猫咪给您点赞，喵爪印已盖上！🐾',
    '喵呼~记账就是这么简单！猫咪为您感到骄傲！😸',
    '喵嗷呜~记账完成！今天离\"猫财神\"称号又近了一步！💪',
    '喵~记好了！猫咪相信您一定能养成良好的消费习惯！🌈'
  ],

  // 空状态提示语
  emptyMessages: {
    records: '今天还没有消费记录喵~\n点击下方按钮开始记账吧！',
    statistics: '还没有足够的数据进行分析喵~\n先记几笔账再来看看吧！',
    search: '没有找到匹配的记录喵~\n试试换个分类筛选？'
  },

  // 默认分类列表
  defaultCategories: [
    { name: '餐饮', icon: 'food', color: '#FF8C69' },
    { name: '交通', icon: 'transport', color: '#42A5F5' },
    { name: '购物', icon: 'shopping', color: '#AB47BC' },
    { name: '娱乐', icon: 'entertainment', color: '#FFA726' },
    { name: '住房', icon: 'housing', color: '#78909C' },
    { name: '医疗', icon: 'medical', color: '#EF5350' },
    { name: '教育', icon: 'education', color: '#66BB6A' },
    { name: '宠物', icon: 'pets', color: '#EC407A' },
    { name: '其他', icon: 'other', color: '#BDBDBD' }
  ],

  // 猫咪吉祥物表情映射
  mascotExpressions: {
    happy: { text: '喵~开心！', animation: 'bounce' },
    thinking: { text: '喵...让我想想...', animation: 'ear-wiggle' },
    surprised: { text: '喵！？', animation: 'jump' },
    sleeping: { text: 'zzZ...喵...', animation: 'breathe' },
    proud: { text: '喵哼~厉害吧！', animation: 'chest-puff' },
    worried: { text: '喵...要注意了...', animation: 'tail-flick' }
  },

  // 消费建议模板
  adviceTemplates: {
    overspend: '喵~这个月在{category}上的支出比上月多了{percent}%呢！小猫咪提醒您注意控制一下哦~',
    goodHabit: '喵~您这个月{category}支出控制得很好！比上月少了{percent}%，猫咪给您点赞！🐾',
    warning: '喵呜！这个月总支出已达到预算的{percent}%了，还剩{days}天，日均可用{amount}元哦~',
    suggestion: '喵~猫咪发现您最近在{category}上支出较多，建议可以尝试：{tip}'
  }
};

module.exports = Theme;