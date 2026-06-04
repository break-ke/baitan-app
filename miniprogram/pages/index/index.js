const db = wx.cloud.database();
const _ = db.command;
const util = require('../../utils/util');
Page({
  data: { todayRevenue:0, todayOrders:0, monthRevenue:0, recentOrders:[], activeStall:null, today:'', stallDuration:'00:00' },

  // 安全取数值（兼容MongoDB扩展JSON）
  safeNum(v) {
    if (v === null || v === undefined) return 0;
    if (typeof v === 'number') return v;
    if (typeof v === 'object') {
      if (v.$numberInt) return parseInt(v.$numberInt);
      if (v.$numberDouble) return parseFloat(v.$numberDouble);
      if (v.$numberLong) return parseInt(v.$numberLong);
      return 0;
    }
    return Number(v) || 0;
  },

  onLoad() {
    this.setData({ today: util.formatDate(new Date()) });
    this.loadDashboard();
    this.checkActiveStall();
  },
  onShow() { this.loadDashboard(); this.checkActiveStall(); },

  async loadDashboard() {
    const today = util.formatDate(new Date());
    const monthRange = util.getMonthRange();
    try {
      const todayRes = await db.collection('orders').where(_.and([{ date: today }])).count();
      const todayOrdersData = await db.collection('orders').where({ date: today }).get();
      let todayRevenue = 0;
      todayOrdersData.data.forEach(o => { todayRevenue += this.safeNum(o.totalAmount); });

      const monthOrders = await db.collection('orders').where(_.and([
        { date: _.gte(monthRange.start) }, { date: _.lte(monthRange.end) }
      ])).get();
      let monthRevenue = 0;
      monthOrders.data.forEach(o => { monthRevenue += this.safeNum(o.totalAmount); });

      const recentRes = await db.collection('orders').orderBy('createTime','desc').limit(5).get();
      // 处理recentOrders确保totalAmount是安全数字
      const recentOrders = recentRes.data.map(o => ({
        ...o,
        _amount: (() => {
          const v = this.safeNum(o.totalAmount);
          return '¥' + v.toFixed(2);
        })(),
        goodsCount: this.safeNum(o.goodsCount)
      }));

      this.setData({
        todayRevenue: todayRevenue.toFixed(2),
        todayOrders: todayRes.total,
        monthRevenue: monthRevenue.toFixed(2),
        recentOrders
      });
    } catch(e) { console.error(e); }
  },

  async checkActiveStall() {
    try {
      const res = await db.collection('stalls').where({ status:'active' }).get();
      if(res.data.length > 0) {
        this.setData({ activeStall: res.data[0] });
        this.updateStallDuration();
      } else this.setData({ activeStall: null, stallDuration:'00:00' });
    } catch(e) {}
  },

  updateStallDuration() {
    if(!this.data.activeStall) return;
    if(this._stallTimer) clearInterval(this._stallTimer);
    this._stallTimer = setInterval(() => {
      const cur = this.data.activeStall;
      if(!cur || !cur.createTime) return;
      const start = new Date(cur.createTime).getTime();
      const diff = Date.now() - start;
      const h = Math.floor(diff / 3600000);
      const m = Math.floor((diff % 3600000) / 60000);
      const sec = Math.floor((diff % 60000) / 1000);
      this.setData({ stallDuration: `${String(h).padStart(2,'0')}:${String(m).padStart(2,'0')}:${String(sec).padStart(2,'0')}` });
    }, 1000);
    // 立即计算一次
    const cur2 = this.data.activeStall;
    if(cur2 && cur2.createTime) {
      const start = new Date(cur2.createTime).getTime();
      const diff = Date.now() - start;
      const h = Math.floor(diff / 3600000);
      const m = Math.floor((diff % 3600000) / 60000);
      this.setData({ stallDuration: `${String(h).padStart(2,'0')}:${String(m).padStart(2,'0')}` });
    }
  },

  formatTime(isoStr) {
    if (!isoStr) return '';
    const d = new Date(isoStr);
    return `${String(d.getHours()).padStart(2,'0')}:${String(d.getMinutes()).padStart(2,'0')}`;
  },

  formatMoney(amount) {
    return this.safeNum(amount).toFixed(2);
  },

  async startStall() {
    if(this.data.activeStall) { wx.showToast({ title:'已在出摊中', icon:'none' }); return; }
    wx.switchTab({ url:'/pages/stall/stall' });
  },
  async endStall() {
    const stall = this.data.activeStall;
    if(!stall) return;
    try {
      const now = new Date();
      await db.collection('stalls').doc(stall._id).update({
        data: { status:'ended', endTime: util.formatDateTime(now) }
      });
      if(this._stallTimer) clearInterval(this._stallTimer);
      this.setData({ activeStall: null, stallDuration:'00:00' });
      wx.showToast({ title:'收摊啦！' });
    } catch(e) { console.error(e); }
  },
  goToGoods() { wx.switchTab({ url:'/pages/goods/goods' }); },
  goToOrder() { wx.switchTab({ url:'/pages/order/order' }); },
  goToCheckout() { wx.navigateTo({ url:'/pages/checkout/checkout' }); },
  goToProfit() { wx.switchTab({ url:'/pages/profit/profit' }); },
  goToCustomer() { wx.navigateTo({ url:'/pages/customer/customer' }); },
  goToPurchases() { wx.navigateTo({ url:'/pages/purchases/purchases' }); },
  goToMenu() { wx.navigateTo({ url:'/pages/menu/menu' }); }
});
