const db = wx.cloud.database();
const _ = db.command;
const app = getApp();
Page({
  data: {
    categories:[{name:'全部',icon:'📋'},{name:'小吃',icon:'🍢'},{name:'饮品',icon:'🥤'},{name:'其他',icon:'📌'}],
    currentCate:'全部', goods:[], filteredGoods:[],
    cart:[], totalAmount:'0.00', payMethod:'cash',
    // 日历
    year:0, month:0, calendarDays:[], selectedDate:'',
    selectedDateStr:'', selectedIsToday:false,
    selectedOrders:0, selectedRevenue:'0.00', selectedYesterday:'0.00', selectedChange:0,
    todayDate:'', todayOrders:0, todayRevenue:'0.00',
    monthData:{} // { "2026-06-03": { orders:5, revenue:380 }, ... }
  },
  safeNum(v) { if(!v)return 0; if(typeof v==='object'){if(v.$numberInt)return parseInt(v.$numberInt);if(v.$numberDouble)return parseFloat(v.$numberDouble);return 0;} return Number(v)||0; },

  onLoad() {
    const now = new Date();
    const today = `${now.getFullYear()}-${String(now.getMonth()+1).padStart(2,'0')}-${String(now.getDate()).padStart(2,'0')}`;
    this.setData({ year: now.getFullYear(), month: now.getMonth()+1, selectedDate: today, todayDate: today });
    this.buildCalendar();
    this.loadGoods(this.data.selectedDate);
    this.loadMonthData();
  },
  onShow() { this.loadGoods(this.data.selectedDate); this.loadMonthData(); },

  // 生成日历格子
  buildCalendar() {
    const { year, month } = this.data;
    const firstDay = new Date(year, month-1, 1).getDay();
    const daysInMonth = new Date(year, month, 0).getDate();
    const calendarDays = [];
    for (let i=0; i<firstDay; i++) calendarDays.push({ empty:true });
    for (let d=1; d<=daysInMonth; d++) {
      const dateStr = `${year}-${String(month).padStart(2,'0')}-${String(d).padStart(2,'0')}`;
      calendarDays.push({ day:d, date:dateStr, isToday:dateStr===this.data.todayDate, selected:dateStr===this.data.selectedDate });
    }
    this.setData({ calendarDays });
  },

  // 上月/下月
  prevMonth() {
    let { year, month } = this.data;
    month--; if(month<1){month=12;year--;}
    this.setData({ year, month }); this.buildCalendar(); this.loadMonthData();
  },
  nextMonth() {
    let { year, month } = this.data;
    month++; if(month>12){month=1;year++;}
    this.setData({ year, month }); this.buildCalendar(); this.loadMonthData();
  },

  // 选日期
  selectDay(e) {
    const { date } = e.currentTarget.dataset;
    if (!date) return;
    this.setData({ selectedDate: date });
    this.buildCalendar();
    this.updateSelectedStats();
    this.loadGoods(date);
  },

  // 加载整月数据
  async loadMonthData() {
    const { year, month } = this.data;
    const start = `${year}-${String(month).padStart(2,'0')}-01`;
    const end = `${year}-${String(month).padStart(2,'0')}-${new Date(year, month, 0).getDate()}`;
    try {
      const res = await db.collection('orders').where(_.and([{date:_.gte(start)},{date:_.lte(end)}])).get();
      const monthData = {};
      res.data.forEach(o => {
        const d = o.date;
        if (!monthData[d]) monthData[d] = { orders:0, revenue:0 };
        monthData[d].orders++;
        monthData[d].revenue += this.safeNum(o.totalAmount);
      });
      // 保留两位小数
      Object.keys(monthData).forEach(k => { monthData[k].revenue = parseFloat(monthData[k].revenue.toFixed(2)); });
      this.setData({ monthData });
      this.updateSelectedStats();
      this.buildCalendar(); // 刷新日历标记
    } catch(e) { console.error(e); }
  },

  // 更新选中日的统计
  updateSelectedStats() {
    const { selectedDate, monthData, todayDate } = this.data;
    const d = monthData[selectedDate] || { orders:0, revenue:0 };
    const yesterday = new Date(selectedDate);
    yesterday.setDate(yesterday.getDate()-1);
    const yStr = `${yesterday.getFullYear()}-${String(yesterday.getMonth()+1).padStart(2,'0')}-${String(yesterday.getDate()).padStart(2,'0')}`;
    const yd = monthData[yStr] || { orders:0, revenue:0 };
    const change = yd.revenue > 0 ? ((d.revenue - yd.revenue) / yd.revenue * 100).toFixed(0) : (d.revenue > 0 ? 100 : 0);
    this.setData({
      selectedDateStr: selectedDate,
      selectedIsToday: selectedDate === todayDate,
      selectedOrders: d.orders,
      selectedRevenue: d.revenue.toFixed(2),
      selectedYesterday: yd.revenue.toFixed(2),
      selectedChange: change
    });
  },

  async loadGoods(dateForSales) {
    const salesDate = dateForSales || this.data.todayDate;
    try {
      const res = await db.collection('goods').where({ stock: _.gt(-1) }).get();
      const goods = res.data;
      const orderRes = await db.collection('orders').where({ date: salesDate }).get();
      const sales = {};
      orderRes.data.forEach(o => { if(o.items) o.items.forEach(item => { sales[item.name] = (sales[item.name]||0) + (item.qty||1); }); });
      goods.forEach(g => { g.todaySales = sales[g.name] || 0; });
      this.setData({ goods }); this.filterGoods();
    } catch(e) { console.error(e); }
  },
  filterGoods() { let list=this.data.goods; if(this.data.currentCate!=='全部') list=list.filter(g=>g.category===this.data.currentCate); this.setData({filteredGoods:list}); },
  switchCate(e) { this.setData({currentCate:e.currentTarget.dataset.cate}); this.filterGoods(); },
  addToCart(e) {
    const item=e.currentTarget.dataset.item; let cart=[...this.data.cart]; const idx=cart.findIndex(c=>c._id===item._id);
    const cur=idx>=0?cart[idx].qty:0; if(cur+1>item.stock){wx.showToast({title:`库存不足(仅剩${item.stock})`,icon:'none'});return;}
    if(idx>=0) cart[idx].qty+=1; else cart.push({...item,qty:1});
    this.setData({cart}); this.calcTotal();
  },
  changeQty(e) {
    const idx=e.currentTarget.dataset.index; const dir=e.currentTarget.dataset.dir; let cart=[...this.data.cart]; const item=cart[idx];
    if(dir==='+'){ if(item.qty+1>item.stock){wx.showToast({title:`库存不足(仅剩${item.stock})`,icon:'none'});return;} item.qty+=1; }
    else{ item.qty-=1; if(item.qty<=0) cart.splice(idx,1); }
    this.setData({cart}); this.calcTotal();
  },
  calcTotal() { let t=0; this.data.cart.forEach(c=>{t+=c.price*c.qty;}); this.setData({totalAmount:t.toFixed(2)}); },
  itemTotal(i) { const item=this.data.cart[i]; if(!item) return'0.00'; return(item.price*item.qty).toFixed(2); },
  setPayMethod(e) { this.setData({payMethod:e.currentTarget.dataset.method}); },
  async confirmOrder() {
    if(this.data.cart.length===0) return;
    try {
      await db.collection('orders').add({data:{items:this.data.cart.map(c=>({name:c.name,price:c.price,qty:c.qty})),totalAmount:parseFloat(this.data.totalAmount),payMethod:this.data.payMethod,date:this.data.todayDate,createTime:new Date(),goodsCount:this.data.cart.reduce((a,c)=>a+c.qty,0)}});
      for(const c of this.data.cart){ if(c._id){ try{ const fr=await db.collection('goods').doc(c._id).get(); if(fr.data) await db.collection('goods').doc(c._id).update({data:{stock:Math.max(0,(fr.data.stock||0)-c.qty),salesCount:(fr.data.salesCount||0)+c.qty}}); }catch(e){console.log(e);} } }
      this.setData({cart:[],totalAmount:'0.00'}); wx.showToast({title:'收款成功！',icon:'success'});
      this.loadGoods(); this.loadMonthData();
    } catch(e){console.error(e);wx.showToast({title:'操作失败',icon:'error'});}
  },
  goToGoods() { wx.switchTab({url:'/pages/goods/goods'}); },
  clearCart() { this.setData({cart:[],totalAmount:'0.00'}); }
});
