// app.js
App({
  onLaunch: function () {
    if (!wx.cloud) {
      console.error('请使用 2.2.3 或以上的基础库以使用云能力');
    } else {
      wx.cloud.init({
        env: 'cloudbase-d4grz5382607a8e69',
        traceUser: true,
      });
    }

    const sysInfo = wx.getSystemInfoSync();
    this.globalData.systemInfo = sysInfo;

    // 自动初始化数据库集合
    this.initDatabase();
  },

  // 初始化数据库集合
  initDatabase: function (retryCount = 0) {
    const db = wx.cloud.database();
    const inited = wx.getStorageSync('db_inited');
    
    if (inited) {
      console.log('数据库已初始化');
      return;
    }

    console.log('正在初始化数据库...');

    // 先尝试直接添加一个测试记录，看集合是否已存在
    db.collection('goods').count().then(res => {
      // 集合存在，设置标记
      console.log('数据库集合已存在');
      wx.setStorageSync('db_inited', true);
    }).catch(err => {
      // 集合不存在，调用云函数创建
      wx.cloud.callFunction({
        name: 'initDB',
        success: (res) => {
          console.log('数据库初始化结果:', res.result);
          wx.setStorageSync('db_inited', true);
          wx.showToast({ title: '数据库初始化成功 ✓', icon: 'success' });
        },
        fail: (err2) => {
          console.error('initDB失败:', err2);
          if (retryCount < 5) {
            // 重试，间隔逐渐增大
            const delay = (retryCount + 1) * 2000;
            console.log(`将在${delay/1000}秒后重试 (第${retryCount + 1}次)`);
            setTimeout(() => {
              this.initDatabase(retryCount + 1);
            }, delay);
          } else {
            wx.showToast({
              title: '数据库初始化失败，请检查网络后重启小程序',
              icon: 'none',
              duration: 3000
            });
          }
        }
      });
    });
  },

  globalData: {
    systemInfo: null,
    currentStallId: null,
    today: function () {
      const d = new Date();
      const year = d.getFullYear();
      const month = String(d.getMonth() + 1).padStart(2, '0');
      const day = String(d.getDate()).padStart(2, '0');
      return `${year}-${month}-${day}`;
    },
  },
});
