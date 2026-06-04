const db = wx.cloud.database();
const app = getApp();
Page({
  data: {
    wxQrCode: '/images/qrcode-placeholder.png',
    aliQrCode: '/images/qrcode-placeholder.png',
    amount: '',
    voiceEnabled: true,
    quickAmounts: ['5','10','15','20','50','100']
  },
  onLoad() { this.loadQrCodes(); },
  onShow() { this.loadQrCodes(); },

  loadQrCodes() {
    // 从本地缓存读取收款码
    const wxQr = wx.getStorageSync('my_wx_qrcode');
    const aliQr = wx.getStorageSync('my_ali_qrcode');
    this.setData({
      wxQrCode: wxQr || '/images/qrcode-placeholder.png',
      aliQrCode: aliQr || '/images/qrcode-placeholder.png'
    });
  },

  replaceQR(e) {
    const type = e.currentTarget.dataset.type;
    wx.chooseImage({
      count: 1,
      sizeType: ['compressed'],
      success: async (res) => {
        const filePath = res.tempFilePaths[0];
        wx.showLoading({ title:'上传中...' });
        try {
          const cloudRes = await wx.cloud.uploadFile({
            cloudPath: `qrcodes/${type}_${Date.now()}.png`,
            filePath: filePath
          });
          const fileID = cloudRes.fileID;
          // 存本地缓存
          if (type === 'wx') {
            wx.setStorageSync('my_wx_qrcode', fileID);
            this.setData({ wxQrCode: fileID });
          } else {
            wx.setStorageSync('my_ali_qrcode', fileID);
            this.setData({ aliQrCode: fileID });
          }
          // 也存云端一份
          try {
            const key = type === 'wx' ? 'wxQrCode' : 'aliQrCode';
            await db.collection('settings').doc('qrcodes').update({
              data: { [key]: fileID }
            });
          } catch(e) {
            await db.collection('settings').add({
              _id: 'qrcodes',
              wxQrCode: type === 'wx' ? fileID : '',
              aliQrCode: type === 'ali' ? fileID : ''
            });
          }
          wx.hideLoading();
          wx.showToast({ title:'已更新' });
        } catch(e) {
          wx.hideLoading();
          wx.showToast({ title:'上传失败', icon:'error' });
        }
      }
    });
  },

  onAmountInput(e) { this.setData({ amount: e.detail.value }); },

  setQuickAmount(e) { this.setData({ amount: e.currentTarget.dataset.amount }); },

  toggleVoice(e) { this.setData({ voiceEnabled: e.detail.value }); },

  async markReceived() {
    const amount = parseFloat(this.data.amount) || 0;
    try {
      await db.collection('orders').add({
        data: {
          items: [{ name:'扫码收款', price: amount, qty:1 }],
          totalAmount: amount,
          payMethod: 'scan',
          date: new Date().toISOString().slice(0,10),
          createTime: new Date(),
          goodsCount: 1,
          note: '收款码收款'
        }
      });
      wx.showToast({ title: `已收款 ¥${amount.toFixed(2)}`, icon:'success' });
      this.setData({ amount: '' });
    } catch(e) {
      console.error(e);
      wx.showToast({ title:'记录失败', icon:'error' });
    }
  }
});
