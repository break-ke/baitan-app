const db = wx.cloud.database();
Page({
  data: { list:[], filteredList:[], keyword:'', showModal:false, isEdit:false, form:{name:'',tags:'',note:''} },
  onLoad() { this.loadData(); },
  onShow() { this.loadData(); },
  async loadData() {
    try {
      const res = await db.collection('customers').orderBy('lastVisit','desc').get();
      this.setData({ list: res.data });
      this.filter();
    } catch(e) { console.error(e); }
  },
  filter() {
    const kw = this.data.keyword;
    if(!kw) { this.setData({ filteredList: this.data.list }); return; }
    this.setData({ filteredList: this.data.list.filter(c => c.name.includes(kw) || (c.tags && c.tags.includes(kw))) });
  },
  onSearch(e) { this.setData({ keyword: e.detail.value }); this.filter(); },
  showAdd() { this.setData({ showModal:true, isEdit:false, form:{name:'',tags:'',note:''} }); },
  editCustomer(e) {
    const item = e.currentTarget.dataset.item;
    this.setData({ showModal:true, isEdit:true, form:{name:item.name,tags:item.tags||'',note:item.note||''}, editId:item._id });
  },
  closeModal() { this.setData({ showModal:false }); },
  onField(e) { const f=e.currentTarget.dataset.field; const d={}; d['form.'+f]=e.detail.value; this.setData(d); },
  preventClose() {},
  async save() {
    const f = this.data.form;
    if(!f.name) { wx.showToast({ title:'请输入称呼', icon:'none' }); return; }
    try {
      if(this.data.isEdit) {
        await db.collection('customers').doc(this.data.editId).update({ data: { name:f.name, tags:f.tags, note:f.note } });
      } else {
        await db.collection('customers').add({ data: { name:f.name, tags:f.tags, note:f.note, visitCount:0, createTime:new Date() } });
      }
      this.setData({ showModal:false });
      wx.showToast({ title: this.data.isEdit ? '已更新' : '已添加' });
      this.loadData();
    } catch(e) { wx.showToast({ title:'操作失败', icon:'error' }); }
  },
  async deleteCustomer() {
    wx.showModal({ title:'确认删除', content:'确定删除该顾客？', success:async (r) => {
      if(r.confirm) { await db.collection('customers').doc(this.data.editId).remove(); this.setData({showModal:false}); this.loadData(); wx.showToast({title:'已删除'}); }
    }});
  }
});
