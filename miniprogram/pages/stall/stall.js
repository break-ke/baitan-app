const db = wx.cloud.database();
const _ = db.command;
const util = require('../../utils/util');
Page({
  data: {
    activeStall: null,
    stallList: [],
    duration: '00:00:00',
    todayRevenue: '0.00',
    todayOrders: 0,
    formData: { location:'', rating:0, weather:'晴', note:'', latitude:null, longitude:null },
    weathers: ['晴','阴','小雨','大雨','热','冷']
  },
  onLoad() { this.loadData(); },
  onShow() { this.loadData(); },
  async loadData() {
    try {
      const activeRes = await db.collection('stalls').where({ status:'active' }).get();
      const active = activeRes.data.length > 0 ? activeRes.data[0] : null;
      this.setData({ activeStall: active });
      if(active) this.startTimer();
      // 历史记录
      const histRes = await db.collection('stalls').orderBy('createTime','desc').limit(20).get();
      this.setData({ stallList: histRes.data });
      // 今日营收（只有出摊中才显示）
      if(active) {
        const today = util.formatDate(new Date());
        const ordersRes = await db.collection('orders').where({ date:today }).get();
        let rev = 0;
        ordersRes.data.forEach(o => { rev += o.totalAmount || 0; });
        this.setData({ todayRevenue: rev.toFixed(2), todayOrders: ordersRes.data.length });
      }
    } catch(e) { console.error(e); }
  },
  startTimer() {
    if(this._timer) clearInterval(this._timer);
    this._timer = setInterval(() => {
      const st = this.data.activeStall;
      if(!st || !st.createTime) return;
      const start = new Date(st.createTime).getTime();
      const diff = Date.now() - start;
      const h = Math.floor(diff / 3600000);
      const m = Math.floor((diff % 3600000) / 60000);
      const s = Math.floor((diff % 60000) / 1000);
      this.setData({ duration: `${String(h).padStart(2,'0')}:${String(m).padStart(2,'0')}:${String(s).padStart(2,'0')}` });
    }, 1000);
    this.updateDurationNow();
  },
  updateDurationNow() {
    const st = this.data.activeStall;
    if(!st || !st.createTime) return;
    const start = new Date(st.createTime).getTime();
    const diff = Date.now() - start;
    const h = Math.floor(diff / 3600000);
    const m = Math.floor((diff % 3600000) / 60000);
    const s = Math.floor((diff % 60000) / 1000);
    this.setData({ duration: `${String(h).padStart(2,'0')}:${String(m).padStart(2,'0')}:${String(s).padStart(2,'0')}` });
  },
  async startStall() {
    const f = this.data.formData;
    const now = new Date();
    const stallData = {
      location: f.location || '未记录',
      rating: f.rating,
      weather: f.weather,
      note: f.note,
      latitude: f.latitude,
      longitude: f.longitude,
      status: 'active',
      date: util.formatDate(now),
      startTime: util.formatTime(now),
      createTime: now
    };
    try {
      const res = await db.collection('stalls').add({ data: stallData });
      stallData._id = res._id;
      this.setData({
        activeStall: stallData,
        duration: '00:00:00',
        todayRevenue: '0.00',
        todayOrders: 0
      });
      this.startTimer();
      wx.showToast({ title:'出摊了！加油！' });
    } catch(e) {
      console.error(e);
      wx.showToast({ title:'启动失败', icon:'error' });
    }
  },
  async endStall() {
    const stall = this.data.activeStall;
    if(!stall) return;
    wx.showModal({
      title:'结束出摊',
      content:`出摊时长：${this.data.duration}`, success: async (res) => {
        if(res.confirm) {
          const now = new Date();
          try {
            await db.collection('stalls').doc(stall._id).update({
              data: { status:'ended', endTime: util.formatTime(now), endDate: util.formatDate(now) }
            });
            if(this._timer) clearInterval(this._timer);
            // 数据清零
            this.setData({
              activeStall: null,
              duration: '00:00:00',
              todayRevenue: '0.00',
              todayOrders: 0,
              formData: { location:'', rating:0, weather:'晴', note:'', latitude:null, longitude:null }
            });
            wx.showToast({ title:'收摊啦！今天辛苦了！' });
            this.loadData();
          } catch(e) { console.error(e); }
        }
      }
    });
  },
  onFieldChange(e) {
    const field = e.currentTarget.dataset.field;
    const d={}; d['formData.'+field]=e.detail.value; this.setData(d);
  },
  setRating(e) {
    this.setData({ 'formData.rating': e.currentTarget.dataset.rating });
  },
  setWeather(e) {
    this.setData({ 'formData.weather': e.currentTarget.dataset.w });
  },
  chooseLocation() {
    wx.chooseLocation({
      success: (res) => {
        this.setData({
          'formData.location': res.name,
          'formData.latitude': res.latitude,
          'formData.longitude': res.longitude
        });
      },
      fail: (err) => { console.error(err); }
    });
  },
  starRating(rating) {
    return '★'.repeat(rating);
  }
});
