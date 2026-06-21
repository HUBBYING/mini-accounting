/**
 * 咪来记账 - 语音识别封装
 * 封装微信 RecorderManager 和语音识别
 */

const recorderManager = wx.getRecorderManager();
let isRecording = false;
let recordStartTime = 0;

/**
 * 初始化录音管理器
 * @returns {RecorderManager}
 */
function initRecorder() {
  // 监听录音开始
  recorderManager.onStart(() => {
    isRecording = true;
    recordStartTime = Date.now();
    console.log('[voice] Recording started');
  });

  // 监听录音停止
  recorderManager.onStop((res) => {
    isRecording = false;
    console.log('[voice] Recording stopped:', res);
  });

  // 监听录音错误
  recorderManager.onError((err) => {
    isRecording = false;
    console.error('[voice] Recorder error:', err);
  });

  // 监听录音帧数据（用于声波显示）
  recorderManager.onFrameRecorded((res) => {
    // res.frameBuffer - 录音分片数据
  });

  return recorderManager;
}

/**
 * 开始录音
 * @param {object} options - 可选配置
 * @returns {Promise}
 */
function startRecord(options = {}) {
  return new Promise((resolve, reject) => {
    // 先检查权限
    wx.getSetting({
      success: (settingRes) => {
        if (!settingRes.authSetting['scope.record']) {
          // 未授权，请求权限
          wx.authorize({
            scope: 'scope.record',
            success: () => doStart(),
            fail: () => reject(new Error('录音权限被拒绝喵~'))
          });
        } else {
          doStart();
        }
      },
      fail: () => reject(new Error('无法获取权限设置'))
    });

    function doStart() {
      recorderManager.start({
        duration: options.maxDuration || 60000,
        sampleRate: options.sampleRate || 16000,
        numberOfChannels: options.numberOfChannels || 1,
        encodeBitRate: options.encodeBitRate || 48000,
        format: options.format || 'mp3'
      });
      resolve();
    }
  });
}

/**
 * 停止录音
 * @returns {Promise<{tempFilePath: string, duration: number}>}
 */
function stopRecord() {
  return new Promise((resolve, reject) => {
    if (!isRecording) {
      reject(new Error('当前没有在录音'));
      return;
    }
    recorderManager.onStop((res) => {
      const duration = Math.round((Date.now() - recordStartTime) / 1000);
      resolve({
        tempFilePath: res.tempFilePath,
        duration
      });
    });
    recorderManager.stop();
  });
}

/**
 * 获取录音权限状态
 * @returns {Promise<boolean>}
 */
function getAuthSetting() {
  return new Promise((resolve) => {
    wx.getSetting({
      success: (res) => {
        resolve(!!res.authSetting['scope.record']);
      },
      fail: () => resolve(false)
    });
  });
}

/**
 * 请求录音权限
 * @returns {Promise<boolean>}
 */
function requestAuth() {
  return new Promise((resolve) => {
    wx.authorize({
      scope: 'scope.record',
      success: () => resolve(true),
      fail: () => resolve(false)
    });
  });
}

/**
 * 获取当前录音状态
 * @returns {boolean}
 */
function getIsRecording() {
  return isRecording;
}

/**
 * 获取录音时长（秒）
 * @returns {number}
 */
function getDuration() {
  if (!isRecording) return 0;
  return Math.round((Date.now() - recordStartTime) / 1000);
}

module.exports = {
  initRecorder,
  startRecord,
  stopRecord,
  getAuthSetting,
  requestAuth,
  getIsRecording,
  getDuration,
  recorderManager
};