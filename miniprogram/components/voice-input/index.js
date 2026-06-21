/**
 * 咪来记账 - 语音输入按钮组件
 * 长按录音，松手停止并识别
 */

const voice = require('../../utils/voice');

Component({
  properties: {
    disabled: {
      type: Boolean,
      value: false
    },
    recordingText: {
      type: String,
      value: '喵~正在听您说话...'
    },
    maxDuration: {
      type: Number,
      value: 60
    }
  },

  data: {
    isRecording: false,
    duration: 0
  },

  lifetimes: {
    attached() {
      voice.initRecorder();
      this._timer = null;
    },
    detached() {
      if (this._timer) clearInterval(this._timer);
    }
  },

  methods: {
    /**
     * 按下开始录音
     */
    async onTouchStart(e) {
      if (this.properties.disabled) return;

      // 检查权限
      const hasAuth = await voice.getAuthSetting();
      if (!hasAuth) {
        const granted = await voice.requestAuth();
        if (!granted) {
          this.triggerEvent('recordError', {
            error: '录音权限被拒绝喵~请在设置中开启麦克风权限'
          });
          return;
        }
      }

      try {
        await voice.startRecord({ maxDuration: this.properties.maxDuration });
        this.setData({ isRecording: true, duration: 0 });

        // 开始计时
        this._timer = setInterval(() => {
          this.setData({ duration: voice.getDuration() });
        }, 1000);

        this.triggerEvent('recordStart');
      } catch (err) {
        console.error('[voice-input] start record failed:', err);
        this.triggerEvent('recordError', { error: err.message });
      }
    },

    /**
     * 松手停止录音
     */
    async onTouchEnd(e) {
      if (!this.data.isRecording) return;

      this.setData({ isRecording: false });
      if (this._timer) clearInterval(this._timer);

      try {
        const result = await voice.stopRecord();
        const duration = result.duration;

        // 检查录音时长
        if (duration < 1) {
          this.triggerEvent('recordError', {
            error: '喵~录音时间太短了，请再试一次'
          });
          return;
        }

        // === 语音识别方案（按优先级） ===
        // 方案1：微信同声传译插件（推荐，免费，无需额外申请）
        //   在小程序管理后台 → 设置 → 第三方插件 → 添加 "wx069ba97219f66d99"
        //   使用插件文档：https://mp.weixin.qq.com/wxopen/plugindevdoc?appid=wx069ba97219f66d99
        //
        // 方案2：微信云调用 AI 语音识别（需开通云开发+AI能力）
        //   在云函数中调用 cloud.openapi.voicedata.recognise()
        //
        // 方案3：第三方服务（百度语音/讯飞等）
        //   将录音文件上传到云存储，云函数调用第三方API转文字
        //
        // 当前：如果未配置插件，给出友好引导

        // 尝试调用云函数进行语音识别
        try {
          const uploadRes = await wx.cloud.uploadFile({
            cloudPath: `voice/${Date.now()}_${Math.random().toString(36).slice(2,6)}.mp3`,
            filePath: result.tempFilePath
          });

          const recognitionRes = await wx.cloud.callFunction({
            name: 'accounting',
            data: {
              action: 'recognizeVoice',
              fileId: uploadRes.fileID
            }
          });

          if (recognitionRes.result?.success && recognitionRes.result.text) {
            this.triggerEvent('recordEnd', {
              tempFilePath: result.tempFilePath,
              duration,
              text: recognitionRes.result.text
            });
          } else {
            // 语音识别未配置，引导用户使用文字输入
            this.triggerEvent('recordEnd', {
              tempFilePath: result.tempFilePath,
              duration,
              text: '',
              fallbackMessage: '喵~语音识别功能需要安装微信同声传译插件。请在 app.json 中配置插件后使用，现在请用文字输入吧~'
            });
          }
        } catch (err) {
          console.log('Voice recognition not configured, falling back to text input');
          this.triggerEvent('recordEnd', {
            tempFilePath: result.tempFilePath,
            duration,
            text: '',
            fallbackMessage: '喵~语音识别暂不可用，请使用文字输入记账哦~'
          });
        }

      } catch (err) {
        console.error('[voice-input] stop record failed:', err);
        this.triggerEvent('recordError', { error: err.message });
      }
    }
  }
});