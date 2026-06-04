const db = wx.cloud.database();
const _ = db.command;
const util = require('../../utils/util');
Page({
  data: {
    list:[], filteredList:[], totalCostThisMonth:'0', purchaseCount:0, supplierCount:0,
    showModal:false, isEdit:false, editId:null, searchKey:'',
    form:{supplier:'',items:'',qty:'',totalCost:'',note:''},
    goodsNames:['(加载中...)'],
    goodsNameIndex:-1, isManualInput:false,
    payMethods:['现金','微信','支付宝','赊账'],
    payMethodIndex:0
  },
  onLoad() { this.loadData(); },
  onShow() { this.loadData(); },

  async loadData() {
    try {
      const res = await db.collection('purchases').orderBy('createTime','desc').get();
      const list = res.data;
      const monthStart = util.getMonthRange().start;
      const monthEnd = util.getMonthRange().end;
      const monthList = list.filter(p => p.date >= monthStart && p.date <= monthEnd);
      const totalCostThisMonth = monthList.reduce((s,p) => s + (parseFloat(p.totalCost)||0), 0);
      const suppliers = new Set(list.map(p => p.supplier).filter(Boolean));
      this.setData({
        list, filteredList:list, totalCostThisMonth: totalCostThisMonth.toFixed(0),
        purchaseCount: monthList.length, supplierCount: suppliers.size
      });
    } catch(e) { console.error(e); }
  },

  async loadGoodsNames() {
    try {
      const res = await db.collection('goods').field({name:true}).get();
      const names = res.data.map(g => g.name).filter(Boolean);
      // 去重
      const goodsNames = [...new Set(names)];
      goodsNames.push('✏️ 手动输入');
      this.setData({ goodsNames });
    } catch(e) { this.setData({ goodsNames:['✏️ 手动输入'] }); }
  },

  onGoodsSelect(e) {
    const idx = parseInt(e.detail.value);
    const name = this.data.goodsNames[idx];
    if (name === '✏️ 手动输入') {
      this.setData({ goodsNameIndex: -1, isManualInput: true, 'form.items': '', 'form.qty': '' });
      return;
    }
    this.setData({ goodsNameIndex: idx, isManualInput: false, 'form.items': name, 'form.qty': '' });
  },

  showAdd() {
    this.loadGoodsNames();
    this.setData({
      showModal:true, isEdit:false, editId:null,
      form:{supplier:'',items:'',qty:'',totalCost:'',note:''},
      payMethodIndex:0, goodsNameIndex:-1, isManualInput:false
    });
  },

  async editItem(e) {
    const item = e.currentTarget.dataset.item;
    const payIdx = this.data.payMethods.indexOf(item.payMethod || '现金');
    await this.loadGoodsNames();

    // 尝试匹配已有商品名
    const savedItems = item.items || '';
    const goodsNames = this.data.goodsNames;
    let matchedIdx = -1;
    let isManual = false;
    let itemsName = savedItems;
    let itemsQty = '';

    for (let i = 0; i < goodsNames.length; i++) {
      if (goodsNames[i] === '✏️ 手动输入') continue;
      if (savedItems.startsWith(goodsNames[i])) {
        matchedIdx = i;
        itemsName = goodsNames[i];
        itemsQty = savedItems.slice(goodsNames[i].length).trim();
        break;
      }
    }

    if (matchedIdx === -1 && savedItems) {
      // 没匹配到商品，切手动输入模式，尝试拆分
      isManual = true;
      const spaceIdx = savedItems.indexOf(' ');
      if (spaceIdx > 0) {
        itemsName = savedItems.slice(0, spaceIdx).trim();
        itemsQty = savedItems.slice(spaceIdx + 1).trim();
      } else {
        itemsName = savedItems;
        itemsQty = '';
      }
    }

    this.setData({
      showModal:true, isEdit:true, editId:item._id,
      form:{
        supplier:item.supplier || '',
        items:itemsName,
        qty:itemsQty,
        totalCost:String(item.totalCost || ''),
        note:item.note || ''
      },
      payMethodIndex: payIdx >= 0 ? payIdx : 0,
      goodsNameIndex: matchedIdx,
      isManualInput: isManual
    });
  },

  onSearch(e) {
    const val = e.detail.value.trim().toLowerCase();
    const list = this.data.list;
    if(!val) {
      this.setData({ searchKey:e.detail.value, filteredList:list });
      return;
    }
    const filtered = list.filter(p =>
      (p.supplier && p.supplier.toLowerCase().includes(val)) ||
      (p.items && p.items.toLowerCase().includes(val))
    );
    this.setData({ searchKey:e.detail.value, filteredList:filtered });
  },

  clearSearch() {
    this.setData({ searchKey:'', filteredList:this.data.list });
  },

  closeModal() { this.setData({ showModal:false }); },
  preventClose() {},

  onField(e) {
    const f = e.currentTarget.dataset.field;
    const d = {};
    d['form.' + f] = e.detail.value;
    this.setData(d);
  },

  onPayMethod(e) {
    this.setData({ payMethodIndex: parseInt(e.detail.value) });
  },

  async save() {
    const f = this.data.form;
    if(!f.totalCost) { wx.showToast({ title:'请输入花费', icon:'none' }); return; }
    const cost = parseFloat(f.totalCost);
    if(isNaN(cost) || cost <= 0) { wx.showToast({ title:'花费格式不对', icon:'none' }); return; }
    const payMethod = this.data.payMethods[this.data.payMethodIndex];
    // 合并商品名 + 数量
    let items = f.items || '';
    if (f.qty) items = items ? items + ' ' + f.qty : f.qty;
    try {
      if(this.data.isEdit) {
        await db.collection('purchases').doc(this.data.editId).update({
          data: {
            supplier:f.supplier, items:items, totalCost:cost,
            payMethod, note:f.note
          }
        });
        wx.showToast({ title:'已更新' });
      } else {
        await db.collection('purchases').add({
          data: {
            supplier:f.supplier, items:items, totalCost:cost,
            payMethod, note:f.note,
            date:util.formatDate(new Date()),
            createTime:new Date()
          }
        });
        wx.showToast({ title:'已记录' });
      }
      this.setData({ showModal:false });
      this.loadData();
    } catch(e) {
      console.error(e);
      wx.showToast({ title:'保存失败', icon:'error' });
    }
  },

  async deleteItem() {
    wx.showModal({
      title:'确认删除',
      content:'确定要删除这条进货记录吗？',
      success: async (res) => {
        if(res.confirm) {
          try {
            await db.collection('purchases').doc(this.data.editId).remove();
            wx.showToast({ title:'已删除' });
            this.setData({ showModal:false });
            this.loadData();
          } catch(e) {
            wx.showToast({ title:'删除失败', icon:'error' });
          }
        }
      }
    });
  }
});
