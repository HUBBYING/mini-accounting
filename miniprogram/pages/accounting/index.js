/**
 * 咪来记账 - 对话式记账页面
 * 支持文字和语音输入，AI解析消费信息
 */

const ai = require('../../utils/ai');
const db = require('../../utils/db');
const storage = require('../../utils/storage');
const format = require('../../utils/format');
const Theme = require('../../theme');

const app = getApp();

Page({
  data: {
    // 聊天消息列表
    messages: [],
    // 用户输入文本
    inputText: '',
    // 是否正在AI解析
    isParsing: false,
    // 欢迎语
    greeting: '喵~告诉我今天花了什么钱，我帮您记账！',
    // 用户头像
    userAvatar: '/images/common/default-avatar.png',
    // 滚动目标
    scrollToId: '',
    // Toast
    toastShow: false,
    toastMessage: '',
    toastType: 'success'
  },

  onLoad() {
    this.initChat();
    this.loadUserAvatar();
  },

  onShow() {
    // 更新问候语
    const greetings = Theme.encouragements;
    const random = greetings[Math.floor(Math.random() * greetings.length)];
    this.setData({
      greeting: `喵~${random.slice(0, 20)}`
    });
  },

  /**
   * 初始化聊天界面
   */
  initChat() {
    // 获取最近的记账记录作为"历史"展示
    const today = format.formatDate(new Date());
    this.setData({
      messages: [{
        id: 'welcome',
        type: 'cat',
        content: `喵~你好！我是咪来记账小管家！\n直接告诉我你今天花了什么钱，比如：\n"中午外卖25元"\n"地铁6块"`,
        status: 'normal',
        timestamp: new Date().getTime()
      }]
    });
  },

  /**
   * 加载用户头像
   */
  loadUserAvatar() {
    const userInfo = app.globalData.userInfo;
    if (userInfo && userInfo.avatarUrl) {
      this.setData({ userAvatar: userInfo.avatarUrl });
    }
  },

  /**
   * 输入框变化
   */
  onInputChange(e) {
    this.setData({ inputText: e.detail.value });
  },

  /**
   * 发送文字消息
   */
  async onSendText() {
    const text = this.data.inputText.trim();
    if (!text || this.data.isParsing) return;

    // 添加用户消息
    this.addMessage({
      type: 'user',
      content: text
    });

    this.setData({ inputText: '', isParsing: true });

    // 调用AI解析
    const result = await ai.parseRecord(text);

    this.setData({ isParsing: false });

    if (result.success && result.data) {
      // 添加猫咪回复 + 确认卡片
      this.addMessage({
        type: 'cat',
        content: `喵~我理解了：${result.data.category}消费 ${format.formatMoney(result.data.amount)}`,
        parsed: result.data,
        status: 'confirming'
      });
    } else {
      // 解析失败
      this.addMessage({
        type: 'cat',
        content: '喵~抱歉，我没能理解这笔消费，能再说详细一点吗？比如加上金额和分类~',
        status: 'error'
      });
    }

    this.scrollToBottom();
  },

  /**
   * 确认记账
   */
  async onConfirmRecord(e) {
    const parsed = e.detail;
    if (!parsed || !parsed.amount) return;

    // 保存到数据库
    try {
      const record = {
        amount: parsed.amount,
        category: parsed.category || '其他',
        description: parsed.description || parsed.note || '',
        note: parsed.note || '',
        recordDate: parsed.date || format.formatDate(new Date()),
        recordTime: parsed.time || '',
        inputType: 'text'
      };

      const result = await wx.cloud.callFunction({
        name: 'accounting',
        data: {
          action: 'createRecord',
          ...record
        }
      });

      if (result.result && result.result.success) {
        // 成功后更新消息状态
        const messages = this.data.messages;
        const lastCatMsg = [...messages].reverse().find(m => m.type === 'cat' && m.status === 'confirming');
        if (lastCatMsg) {
          lastCatMsg.status = 'confirmed';
        }
        this.setData({ messages });

        // 显示鼓励动画
        this.showToast(
          app.getEncouragement(parsed.amount, parsed.category),
          'success'
        );

        // 更新全局今日统计
        app.updateTodayStats(parsed.amount, true);
      } else {
        this.showToast('喵~保存失败，请稍后重试', 'error');
      }
    } catch (err) {
      console.error('[accounting] createRecord error:', err);
      this.showToast('喵~网络出问题了，请稍后重试', 'error');
    }
  },

  /**
   * 取消记账
   */
  onCancelRecord(e) {
    const messages = this.data.messages;
    const lastCatMsg = [...messages].reverse().find(m => m.type === 'cat' && m.status === 'confirming');
    if (lastCatMsg) {
      lastCatMsg.status = 'cancelled';
    }
    this.setData({ messages });
    this.showToast('已取消这笔记录喵~', 'info');
  },

  /**
   * 编辑记账记录
   */
  onEditRecord(e) {
    // 编辑模式，可以修改后再确认
    const parsed = e.detail;
    this.addMessage({
      type: 'user',
      content: `修改：${parsed.category || '其他'} ${format.formatMoney(parsed.amount)} ${parsed.description || ''}`
    });
  },

  /**
   * 语音开始录音
   */
  onVoiceStart() {
    this.showToast('喵~正在听您说话...', 'info');
  },

  /**
   * 语音识别结束
   */
  async onVoiceEnd(e) {
    const { text } = e.detail;
    if (text && text.trim()) {
      this.setData({
        inputText: text.trim()
      });
      // 自动触发发送
      this.onSendText();
    }
  },

  /**
   * 语音识别错误
   */
  onVoiceError(e) {
    this.showToast('喵~没听清楚，请再试一次吧', 'error');
  },

  // ===== 辅助方法 =====

  /**
   * 添加消息
   */
  addMessage(msg) {
    const messages = this.data.messages;
    messages.push({
      id: 'msg_' + Date.now() + '_' + Math.random().toString(36).slice(2, 6),
      timestamp: Date.now(),
      ...msg
    });
    this.setData({ messages });
  },

  /**
   * 滚动到底部
   */
  scrollToBottom() {
    const len = this.data.messages.length;
    this.setData({
      scrollToId: 'msg-' + (len - 1)
    });
  },

  /**
   * 显示Toast
   */
  showToast(message, type = 'success') {
    this.setData({
      toastShow: true,
      toastMessage: message,
      toastType: type
    });

    setTimeout(() => {
      this.setData({ toastShow: false });
    }, 2500);
  },

  onToastClose() {
    this.setData({ toastShow: false });
  }
});