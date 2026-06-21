/**
 * 咪来记账 - userManager 云函数
 * 用户管理：登录注册、资料管理、手机号解密
 */

const cloud = require('wx-server-sdk');
cloud.init({ env: cloud.DYNAMIC_CURRENT_ENV });
const db = cloud.database();
const _ = db.command;

exports.main = async (event, context) => {
  const { action } = event;
  const wxContext = cloud.getWXContext();
  const openid = wxContext.OPENID;

  switch (action) {
    case 'login':
      return await login(openid);
    case 'updateProfile':
      return await updateProfile(event, openid);
    case 'getPhoneNumber':
      return await getPhoneNumber(event, openid);
    case 'getSettings':
      return await getSettings(openid);
    case 'updateSettings':
      return await updateSettings(event, openid);
    default:
      return { success: false, error: `未知操作: ${action}` };
  }
};

/**
 * 用户登录（查询或创建）
 */
async function login(openid) {
  try {
    const result = await db.collection('users').where({ _openid: openid }).get();

    if (result.data.length === 0) {
      // 新用户注册
      const newUser = {
        _openid: openid,
        nickName: '咪来记账用户',
        avatarUrl: '',
        phoneNumber: '',
        catLevel: 1,
        totalRecords: 0,
        consecutiveDays: 0,
        createdAt: new Date(),
        updatedAt: new Date(),
        settings: {
          monthlyBudget: 0,
          themeColor: 'warm-orange',
          voiceEnabled: true,
          reminderEnabled: false,
          reminderThreshold: 0.8,
          currencySymbol: '¥',
          firstDayOfMonth: 1
        }
      };

      const createResult = await db.collection('users').add({ data: newUser });
      return {
        success: true,
        isNewUser: true,
        data: { _id: createResult._id, ...newUser }
      };
    }

    return {
      success: true,
      isNewUser: false,
      data: result.data[0]
    };
  } catch (err) {
    console.error('login error:', err);
    return { success: false, error: err.message };
  }
}

/**
 * 更新用户资料
 */
async function updateProfile(event, openid) {
  const { nickName, avatarUrl } = event;

  try {
    const result = await db.collection('users').where({ _openid: openid }).get();
    if (result.data.length === 0) {
      return { success: false, error: '用户不存在' };
    }

    const data = { updatedAt: new Date() };
    if (nickName !== undefined) data.nickName = nickName;
    if (avatarUrl !== undefined) data.avatarUrl = avatarUrl;

    await db.collection('users').doc(result.data[0]._id).update({ data });

    return { success: true };
  } catch (err) {
    console.error('updateProfile error:', err);
    return { success: false, error: err.message };
  }
}

/**
 * 获取手机号（解密）
 */
async function getPhoneNumber(event, openid) {
  const { encryptedData, iv, code } = event;

  try {
    // 使用微信开放能力解密手机号
    let phoneNumber = '';

    if (code) {
      // getUserPhoneNumber 方式（基础库 2.21.2+）
      const phoneResult = await cloud.openapi.phonenumber.getPhoneNumber({
        code: code
      });
      if (phoneResult.errCode === 0) {
        phoneNumber = phoneResult.phoneInfo?.purePhoneNumber || '';
      }
    } else if (encryptedData && iv) {
      // 传统解密方式
      const sessionResult = await cloud.openapi.security.msgSecCheck({
        content: ''
      });
    }

    if (!phoneNumber) {
      return { success: false, error: '手机号解密失败' };
    }

    // 存储手机号
    const result = await db.collection('users').where({ _openid: openid }).get();
    if (result.data.length > 0) {
      await db.collection('users').doc(result.data[0]._id).update({
        data: { phoneNumber, updatedAt: new Date() }
      });
    }

    return { success: true, phoneNumber };
  } catch (err) {
    console.error('getPhoneNumber error:', err);
    return { success: false, error: err.message };
  }
}

/**
 * 获取用户设置
 */
async function getSettings(openid) {
  try {
    const result = await db.collection('users').where({ _openid: openid }).get();
    if (result.data.length === 0) {
      return { success: false, error: '用户不存在' };
    }
    return { success: true, data: result.data[0].settings || {} };
  } catch (err) {
    console.error('getSettings error:', err);
    return { success: false, error: err.message };
  }
}

/**
 * 更新用户设置
 */
async function updateSettings(event, openid) {
  const { settings } = event;

  try {
    const result = await db.collection('users').where({ _openid: openid }).get();
    if (result.data.length === 0) {
      return { success: false, error: '用户不存在' };
    }

    const currentSettings = result.data[0].settings || {};
    const newSettings = { ...currentSettings, ...settings };

    await db.collection('users').doc(result.data[0]._id).update({
      data: { settings: newSettings, updatedAt: new Date() }
    });

    // 如果更新了月度预算，同步更新 budgets 集合
    if (settings.monthlyBudget !== undefined) {
      const month = new Date().toISOString().slice(0, 7);
      const budgetResult = await db.collection('budgets')
        .where({ _openid: openid, month, category: 'total' })
        .get();

      if (budgetResult.data.length > 0) {
        await db.collection('budgets').doc(budgetResult.data[0]._id).update({
          data: { amount: settings.monthlyBudget, updatedAt: new Date() }
        });
      } else if (settings.monthlyBudget > 0) {
        await db.collection('budgets').add({
          data: {
            _openid: openid,
            userId: result.data[0]._id,
            month,
            category: 'total',
            amount: settings.monthlyBudget,
            spent: 0,
            isOverBudget: false,
            createdAt: new Date(),
            updatedAt: new Date()
          }
        });
      }
    }

    return { success: true, data: newSettings };
  } catch (err) {
    console.error('updateSettings error:', err);
    return { success: false, error: err.message };
  }
}