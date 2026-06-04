// 数据库初始化脚本 - 在微信开发者工具的云开发控制台 -> 数据库 中手动创建集合
// 不需要执行，这里列出所有需要创建的集合供参考

/**
 * 需要的数据库集合（共7个）：
 * 
 * 1. goods    - 商品管理
 * 2. orders   - 订单/收银记录
 * 3. stalls   - 出摊记录
 * 4. purchases - 进货记录
 * 5. customers - 老客管理
 * 6. locations - 位置管理
 * 7. settings  - 配置（如收款码图片）
 */

// 各集合数据格式参考：

// === goods 集合 ===
const goodsExample = {
  name: '烤面筋',        // 商品名称
  price: 5,             // 售价
  cost: 1.5,            // 成本价
  stock: 100,           // 库存
  category: '小吃',      // 分类：小吃/饮品/其他
  salesCount: 0,        // 累计销量
  createTime: new Date(),// 创建时间
};

// === orders 集合 ===
const orderExample = {
  items: [              // 商品明细
    { name: '烤面筋', price: 5, qty: 2 },
    { name: '可乐', price: 3, qty: 1 },
  ],
  totalAmount: 13,       // 总价
  payMethod: 'cash',     // 支付方式：cash/scan
  date: '2026-06-03',    // 日期
  createTime: new Date(),// 创建时间
  goodsCount: 3,         // 商品总数量
  note: '',              // 备注
};

// === stalls 集合 ===
const stallExample = {
  location: '夜市东门',  // 位置
  rating: 4,            // 评分 1-5
  weather: '晴',        // 天气
  note: '',             // 备注
  status: 'active',     // active(出摊中) / ended(已结束)
  date: '2026-06-03',   // 日期
  startTime: '18:00',   // 开始时间
  endTime: '22:30',     // 结束时间
  createTime: new Date(),
};

// === purchases 集合 ===
const purchaseExample = {
  supplier: 'XX批发市场', // 供应商
  items: '鸡翅50斤、可乐5箱', // 进货内容
  totalCost: 350,        // 总花费
  note: '',              // 备注
  date: '2026-06-03',    // 日期
  createTime: new Date(),
};

// === customers 集合 ===
const customerExample = {
  name: '王姐',          // 称呼
  tags: '爱辣、常带小孩', // 标签
  note: '住XX小区',      // 备注
  visitCount: 5,        // 光顾次数
  lastVisit: '2026-06-03', // 最近光顾日期
  createTime: new Date(),
};

// === locations 集合 ===
const locationExample = {
  name: '夜市东门',      // 位置名称
  address: 'XX路与XX街交叉口', // 详细地址
  rating: 4,            // 人流量评分 1-5
  pros: '人流量大、有路灯', // 优点
  cons: '经常查岗',       // 缺点
  notes: '',            // 备注
  visitCount: 10,       // 摆摊次数
  createTime: new Date(),
};

// === settings 集合 ===
// 注意：此集合使用固定 _id: 'qrcodes'
const settingsExample = {
  _id: 'qrcodes',
  wxQrCode: 'cloud://xxx.jpg',  // 微信收款码云存储fileID
  aliQrCode: 'cloud://xxx.jpg', // 支付宝收款码云存储fileID
};

console.log('请手动创建以上7个集合');
