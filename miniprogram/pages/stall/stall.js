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
    revenuePercent: 0,
    formData: { location:'', rating:0, weather:'晴', note:'', latitude:null, longitude:null },
    weathers: ['☀️ 晴','☁️ 阴','🌦 小雨','🌧 大雨','🔥 热','❄️ 冷'],
    // 常用位置
    locationsList: [],
    // 快捷备注标签（支持多选）
    noteTags: ['👥 人多','🙅 人少','👮 查岗','🌧 下雨','🚔 城管'],
    selectedNoteTags: [],
    // 地图选点回显用（解决 input 脏状态不回显的问题）
    selectedLocationName: '',
    // 出摊总结弹窗
    showSummary: false,
    summaryData: { duration:'', orders:0, revenue:'0.00' },
    // 开始出摊表单弹窗
    showStartForm: false,
    // 出摊记录详情
    showRecordDetail: false,
    recordDetail: {}
  },
  onLoad() { this.loadData(); },
  onShow() { this.loadData(); },
  async loadData() {
    try {
      // 加载常用位置
      const locRes = await db.collection('locations').get();
      this.setData({ locationsList: locRes.data || [] });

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
        this.setData({
          todayRevenue: rev.toFixed(2),
          todayOrders: ordersRes.data.length,
          revenuePercent: this.calcRevenuePercent(rev)
        });
      }
    } catch(e) { console.error(e); }
  },
  calcRevenuePercent(revenue) {
    const target = 200;
    const pct = (revenue / target) * 100;
    return Math.min(pct, 100);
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
  // 自动获取天气（出摊开始时）
  async getAutoWeather() {
    try {
      const locRes = await wx.getLocation({ type: 'wgs84' });
      // 填充经纬度到表单
      this.setData({
        'formData.latitude': locRes.latitude,
        'formData.longitude': locRes.longitude
      });
    } catch(e) {
      console.warn('自动获取位置失败，使用手动选择', e);
    }
  },
  // 显示开始出摊表单弹窗
  showStartForm() {
    this.setData({
      showStartForm: true,
      selectedNoteTags: []
    });
  },
  // 隐藏开始出摊表单弹窗
  hideStartForm() {
    this.setData({ showStartForm: false });
  },
  // 从弹窗确认开始出摊
  async confirmStartStall() {
    this.setData({ showStartForm: false });
    await this.startStall();
  },
  async startStall() {
    const f = this.data.formData;
    const now = new Date();
    // 尝试自动获取位置和天气
    await this.getAutoWeather();
    // 取最新的 formData（getAutoWeather 可能已更新经纬度）
    const fd = this.data.formData;
    const stallData = {
      location: fd.location || '未记录',
      rating: fd.rating,
      weather: fd.weather,
      note: fd.note,
      latitude: fd.latitude,
      longitude: fd.longitude,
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
        todayOrders: 0,
        revenuePercent: 0
      });
      this.startTimer();
      wx.showToast({ title:'出摊了！加油！' });
    } catch(e) {
      console.error(e);
      wx.showToast({ title:'启动失败', icon:'error' });
    }
  },
  // 结束出摊 → 弹总结弹窗
  async endStall() {
    const stall = this.data.activeStall;
    if(!stall) return;
    this.setData({
      showSummary: true,
      summaryData: {
        duration: this.data.duration,
        orders: this.data.todayOrders,
        revenue: this.data.todayRevenue
      }
    });
  },
  // 确认收摊
  async confirmEndStall() {
    const stall = this.data.activeStall;
    if(!stall) return;
    const now = new Date();
    try {
      await db.collection('stalls').doc(stall._id).update({
        data: { status:'ended', endTime: util.formatTime(now), endDate: util.formatDate(now) }
      });
      if(this._timer) clearInterval(this._timer);
      this.setData({
        activeStall: null,
        duration: '00:00:00',
        todayRevenue: '0.00',
        todayOrders: 0,
        revenuePercent: 0,
        formData: { location:'', rating:0, weather:'晴', note:'', latitude:null, longitude:null },
        selectedLocationName: '',
        showSummary: false,
        selectedNoteTags: []
      });
      wx.showToast({ title:'收摊啦！今天辛苦了！' });
      this.loadData();
    } catch(e) { console.error(e); }
  },
  // 取消收摊
  cancelEndStall() {
    this.setData({ showSummary: false });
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
          'formData.longitude': res.longitude,
          selectedLocationName: `📍 ${res.name}${res.address ? '（' + res.address + '）' : ''}`
        });
      },
      fail: (err) => {
        console.error('chooseLocation 失败', err);
        wx.showToast({ title: '获取位置失败，请重试', icon: 'none' });
      }
    });
  },
  // 常用位置：底部 ActionSheet 弹出
  toggleLocations() {
    const list = this.data.locationsList;
    if (!list || list.length === 0) {
      wx.showToast({ title: '暂无常用位置', icon: 'none' });
      return;
    }
    const itemList = list.map(item => {
      if (item.latitude) {
        return `📍 ${item.name || item.location || '未命名位置'} (${item.latitude.toFixed(4)}, ${item.longitude.toFixed(4)})`;
      }
      return item.name || item.location || '未命名位置';
    });
    wx.showActionSheet({
      itemList: itemList,
      success: (res) => {
        const loc = list[res.tapIndex];
        this.setData({
          'formData.location': loc.name || loc.location || '',
          'formData.latitude': loc.latitude || null,
          'formData.longitude': loc.longitude || null,
          selectedLocationName: `📍 ${loc.name || loc.location || '未命名位置'}`
        });
      }
    });
  },
  // 快捷备注标签：多选切换
  selectNoteTag(e) {
    const tag = e.currentTarget.dataset.tag;
    let selectedTags = [...this.data.selectedNoteTags];
    const idx = selectedTags.indexOf(tag);
    if (idx > -1) {
      selectedTags.splice(idx, 1);
    } else {
      selectedTags.push(tag);
    }
    this.setData({
      selectedNoteTags: selectedTags,
      'formData.note': selectedTags.join('、')
    });
  },
  // 出摊记录详情
  showRecordDetail(e) {
    const item = e.currentTarget.dataset.item;
    this.setData({
      showRecordDetail: true,
      recordDetail: item
    });
  },
  hideRecordDetail() {
    this.setData({ showRecordDetail: false, recordDetail: {} });
  },
  openLocationMap() {
    const loc = this.data.recordDetail;
    if (loc.latitude && loc.longitude) {
      wx.openLocation({
        latitude: loc.latitude,
        longitude: loc.longitude,
        name: loc.location || '位置',
        scale: 18
      });
    }
  },
  starRating(rating) {
    return '★'.repeat(rating);
  },
  noop() {}
});
