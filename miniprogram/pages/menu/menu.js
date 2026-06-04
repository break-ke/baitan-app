const db = wx.cloud.database();

Page({
  data: {
    loading: true,
    stallName: '',
    location: '',
    hours: '',
    categorizedGoods: [],
    categoriesInfo: [
      { name: '小吃', icon: '🍢', color: 'orange' },
      { name: '饮品', icon: '🥤', color: 'cyan' },
      { name: '其他', icon: '📌', color: 'pink' }
    ]
  },

  onLoad() {
    this.loadMenu();
  },

  onShow() {
    // 每次显示刷新（分享再切回来数据可能变了）
    if (!this.data.loading) this.loadMenu();
  },

  // 菜单页分享出去
  onShareAppMessage() {
    return {
      title: this.data.stallName || '今日菜单',
      path: '/pages/menu/menu',
      imageUrl: ''
    };
  },

  onShareTimeline() {
    return {
      title: this.data.stallName || '今日菜单'
    };
  },

  async loadMenu() {
    this.setData({ loading: true });
    try {
      // 1. 获取所有商品（有库存的排前面）
      const goodsRes = await db.collection('goods')
        .orderBy('createTime', 'desc')
        .get();

      const allGoods = goodsRes.data || [];

      // 2. 按分类分组
      const categorized = this.data.categoriesInfo.map(cat => ({
        ...cat,
        list: allGoods.filter(g => g.category === cat.name)
      })).filter(cat => cat.list.length > 0);

      // 3. 读位置信息
      try {
        const locRes = await db.collection('locations').get();
        if (locRes.data.length > 0) {
          const best = locRes.data[0];
          this.setData({
            stallName: `🛵 ${best.name || ''}`,
            location: best.address || best.name || '',
            hours: best.hours || '每晚 18:00-23:00'
          });
        }
      } catch (e) {
        // 没位置信息就算了
      }

      this.setData({
        categorizedGoods: categorized,
        loading: false
      });
    } catch (e) {
      console.error('加载菜单失败:', e);
      wx.showToast({ title: '加载失败，下拉刷新试试', icon: 'none' });
      this.setData({ loading: false });
    }
  },

  onPullDownRefresh() {
    this.loadMenu().then(() => wx.stopPullDownRefresh());
  }
});
