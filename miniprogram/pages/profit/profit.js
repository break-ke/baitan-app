const db = wx.cloud.database();
const _ = db.command;
const util = require('../../utils/util');
Page({
  data: {
    timeRange: 0,
    totalRevenue: '0.00',
    totalOrders: 0,
    avgOrder: '0.00',
    totalCost: '0.00',
    netProfit: '0.00',
    // 柱状图数据
    chartData: [
      { label:'🌅 早上', key:'morning', amount:0, percent:0, icon:'☀️', time:'6:00-12:00', color:'linear-gradient(90deg,#f59e0b,#d97706)' },
      { label:'☀️ 中午', key:'noon', amount:0, percent:0, icon:'🌤️', time:'12:00-18:00', color:'linear-gradient(90deg,#3b82f6,#2563eb)' },
      { label:'🌙 晚上', key:'night', amount:0, percent:0, icon:'🌙', time:'18:00-24:00', color:'linear-gradient(90deg,#8b5cf6,#7c3aed)' }
    ],
    topGoods: []
  },
  onLoad() { this.loadData(0); },
  onShow() { this.loadData(this.data.timeRange); },
  switchTime(e) {
    const idx = e.currentTarget.dataset.idx;
    this.setData({ timeRange: idx });
    this.loadData(idx);
  },
  // 安全取值
  safeNum(v) {
    if (!v) return 0;
    if (typeof v === 'object') {
      if (v.$numberInt) return parseInt(v.$numberInt);
      if (v.$numberDouble) return parseFloat(v.$numberDouble);
      return 0;
    }
    return Number(v) || 0;
  },
  async loadData(range) {
    let startDate, endDate;
    const today = util.formatDate(new Date());
    if(range === 0) { startDate = endDate = today; }
    else if(range === 1) { const wk = util.getWeekRange(); startDate = wk.start; endDate = wk.end; }
    else { const mo = util.getMonthRange(); startDate = mo.start; endDate = mo.end; }
    try {
      const res = await db.collection('orders')
        .where(_.and([{ date: _.gte(startDate) }, { date: _.lte(endDate) }]))
        .get();
      const orders = res.data;
      
      // 总收入/订单/客单价
      let totalRevenue = 0;
      orders.forEach(o => { totalRevenue += this.safeNum(o.totalAmount); });
      const totalOrders = orders.length;
      const avgOrder = totalOrders > 0 ? (totalRevenue / totalOrders) : 0;

      // 成本
      let totalCost = 0;
      const goodsRes = await db.collection('goods').get();
      const goodsMap = {};
      goodsRes.data.forEach(g => { goodsMap[g.name] = this.safeNum(g.cost); });
      orders.forEach(o => {
        if(o.items) o.items.forEach(item => {
          totalCost += (goodsMap[item.name] || 0) * (item.qty || 1);
        });
      });

      // 时段分析：早(6-11) 中(12-17) 晚(18-23)
      let morning = 0, noon = 0, night = 0;
      orders.forEach(o => {
        const amt = this.safeNum(o.totalAmount);
        if(o.createTime) {
          const d = new Date(o.createTime);
          const h = d.getHours();
          if (h >= 6 && h < 12) morning += amt;
          else if (h >= 12 && h < 18) noon += amt;
          else if (h >= 18 && h < 24) night += amt;
        }
      });
      const maxAmt = Math.max(morning, noon, night, 1);
      const chartData = [
        { label:'🌅 早上', key:'morning', amount:morning.toFixed(0), percent:(morning/maxAmt*100).toFixed(0), icon:'☀️', time:'6:00-12:00', color:'linear-gradient(90deg,#f59e0b,#d97706)' },
        { label:'☀️ 中午', key:'noon', amount:noon.toFixed(0), percent:(noon/maxAmt*100).toFixed(0), icon:'🌤️', time:'12:00-18:00', color:'linear-gradient(90deg,#3b82f6,#2563eb)' },
        { label:'🌙 晚上', key:'night', amount:night.toFixed(0), percent:(night/maxAmt*100).toFixed(0), icon:'🌙', time:'18:00-24:00', color:'linear-gradient(90deg,#8b5cf6,#7c3aed)' }
      ];

      // 商品排行
      const salesCount = {};
      orders.forEach(o => {
        if(o.items) o.items.forEach(item => {
          const key = item.name;
          salesCount[key] = (salesCount[key] || 0) + (item.qty || 1);
        });
      });
      const topGoods = Object.entries(salesCount)
        .map(([name, count]) => ({ name, count }))
        .sort((a, b) => b.count - a.count)
        .slice(0, 5);

      this.setData({
        totalRevenue: totalRevenue.toFixed(2),
        totalOrders,
        avgOrder: avgOrder.toFixed(2),
        totalCost: totalCost.toFixed(2),
        netProfit: (totalRevenue - totalCost).toFixed(2),
        chartData,
        topGoods
      });
    } catch(e) { console.error(e); }
  }
});
