const db = wx.cloud.database();
Page({
  data: { goodsList:[], filteredGoods:[], categories:[{name:'全部',icon:'📋'},{name:'小吃',icon:'🍢'},{name:'饮品',icon:'🥤'},{name:'其他',icon:'📌'}], currentCate:'全部', keyword:'', showModal:false, editItem:{name:'',price:'',cost:'',stock:'',category:'小吃'}, isEdit:false, cateIndex:0, keyboardHeight:0, modalMaxHeight:500 },
  onLoad() {
    this.loadGoods();
    // 监听键盘高度变化，弹窗垫高防抖
    wx.onKeyboardHeightChange(res => {
      this.setData({ keyboardHeight: res.height || 0 });
    });
  },
  onShow() { this.loadGoods(); },
  async loadGoods() {
    try {
      const res = await db.collection('goods').orderBy('createTime','desc').get();
      this.setData({ goodsList: res.data });
      this.filterGoods();
    } catch(e) { console.error(e); }
  },
  filterGoods() {
    let list = this.data.goodsList;
    if(this.data.currentCate !== '全部') list = list.filter(g => g.category === this.data.currentCate);
    if(this.data.keyword) list = list.filter(g => g.name.includes(this.data.keyword));
    this.setData({ filteredGoods: list });
  },
  switchCate(e) {
    this.setData({ currentCate: e.currentTarget.dataset.cate });
    this.filterGoods();
  },
  onSearch(e) {
    this.setData({ keyword: e.detail.value });
    this.filterGoods();
  },
  showAddModal() {
    const sys = wx.getSystemInfoSync();
    const modalMaxHeight = Math.floor(sys.windowHeight * 0.8);
    this.setData({ showModal:true, isEdit:false, editItem:{name:'',price:'',cost:'',stock:'',category:'小吃'}, modalMaxHeight });
  },
  editGoods(e) {
    const item = e.currentTarget.dataset.item;
    const cateIdx = this.data.categories.findIndex(c => c.name === item.category);
    const sys = wx.getSystemInfoSync();
    const modalMaxHeight = Math.floor(sys.windowHeight * 0.8);
    this.setData({ showModal:true, isEdit:true, editItem:{...item}, cateIndex: cateIdx >=0 ? cateIdx : 0, modalMaxHeight });
  },
  closeModal() { this.setData({ showModal:false }); },
  onFieldChange(e) {
    const field = e.currentTarget.dataset.field;
    const val = e.detail.value;
    const d={}; d['editItem.'+field]=val; this.setData(d);
  },
  onCateChange(e) {
    const idx = e.detail.value;
    this.setData({ cateIndex: idx, ['editItem.category']: this.data.categories[idx].name });
  },
  async saveGoods() {
    const item = this.data.editItem;
    if(!item.name || !item.price) { wx.showToast({ title:'请填写名称和售价', icon:'none' }); return; }
    try {
      if(this.data.isEdit) {
        await db.collection('goods').doc(item._id).update({
          data: { name:item.name, price:Number(item.price), cost:Number(item.cost)||0, stock:Number(item.stock)||0, category:item.category }
        });
        wx.showToast({ title:'已更新' });
      } else {
        await db.collection('goods').add({
          data: { name:item.name, price:Number(item.price), cost:Number(item.cost)||0, stock:Number(item.stock)||0, category:item.category, createTime: new Date(), salesCount:0 }
        });
        wx.showToast({ title:'已添加' });
      }
      this.setData({ showModal:false });
      this.loadGoods();
    } catch(e) { console.error(e); wx.showToast({ title:'保存失败', icon:'error' }); }
  },
  async deleteGoods() {
    const item = this.data.editItem;
    wx.showModal({ title:'确认删除', content:`确定删除「${item.name}」？`, success: async (res) => {
      if(res.confirm) {
        await db.collection('goods').doc(item._id).remove();
        this.setData({ showModal:false });
        this.loadGoods();
        wx.showToast({ title:'已删除' });
      }
    }});
  },
  preventClose() {}
});
