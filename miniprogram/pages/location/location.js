const db = wx.cloud.database();
Page({
  data: { list:[], sortedList:[], bestLocation:'', showModal:false, isEdit:false, editId:null, form:{name:'',address:'',rating:0,pros:'',cons:'',notes:'',latitude:null,longitude:null} },
  onLoad() { this.loadData(); },
  onShow() { this.loadData(); },
  async loadData() {
    try {
      const res = await db.collection('locations').orderBy('createTime','desc').get();
      const list = res.data;
      const sorted = [...list].sort((a,b) => (b.rating||0) - (a.rating||0));
      const best = sorted.length > 0 && sorted[0].rating >= 4 ? sorted[0].name : '';
      this.setData({ list, sortedList: list, bestLocation: best });
    } catch(e) { console.error(e); }
  },
  showAdd() { this.setData({ showModal:true, isEdit:false, editId:null, form:{name:'',address:'',rating:0,pros:'',cons:'',notes:'',latitude:null,longitude:null} }); },
  editLocation(e) {
    const item = e.currentTarget.dataset.item;
    this.setData({ showModal:true, isEdit:true, editId:item._id, form:{name:item.name,address:item.address||'',rating:item.rating||0,pros:item.pros||'',cons:item.cons||'',notes:item.notes||'',latitude:item.latitude||null,longitude:item.longitude||null} });
  },
  closeModal() { this.setData({ showModal:false }); },
  onField(e) { const f=e.currentTarget.dataset.field; const d={}; d['form.'+f]=e.detail.value; this.setData(d); },
  preventClose() {},
  chooseMapLocation() {
    wx.chooseLocation({
      success: (res) => {
        this.setData({
          'form.name': res.name,
          'form.address': res.address,
          'form.latitude': res.latitude,
          'form.longitude': res.longitude
        });
      },
      fail: (err) => { console.error(err); }
    });
  },
  viewMap(e) {
    const item = e.currentTarget.dataset.item;
    wx.openLocation({
      latitude: item.latitude,
      longitude: item.longitude,
      name: item.name,
      address: item.address || ''
    });
  },
  setRating(e) { this.setData({ 'form.rating': e.currentTarget.dataset.rating }); },
  async save() {
    const f = this.data.form;
    if(!f.name) { wx.showToast({ title:'请输入位置名称', icon:'none' }); return; }
    try {
      const data = { name:f.name, address:f.address, rating:f.rating, pros:f.pros, cons:f.cons, notes:f.notes, latitude:f.latitude, longitude:f.longitude };
      if(this.data.isEdit) {
        await db.collection('locations').doc(this.data.editId).update({ data });
      } else {
        await db.collection('locations').add({ data: { ...data, visitCount:0, createTime:new Date() } });
      }
      this.setData({ showModal:false });
      wx.showToast({ title: this.data.isEdit ? '已更新' : '已添加' });
      this.loadData();
    } catch(e) { wx.showToast({ title:'操作失败', icon:'error' }); }
  },
  async deleteLocation() {
    wx.showModal({ title:'确认删除', content:'确定删除该位置？', success:async (r) => {
      if(r.confirm) { await db.collection('locations').doc(this.data.editId).remove(); this.setData({showModal:false}); this.loadData(); wx.showToast({title:'已删除'}); }
    }});
  }
});
