// 初始化数据库 - 创建所有集合
const cloud = require('wx-server-sdk')
cloud.init({ env: cloud.DYNAMIC_CURRENT_ENV })
const db = cloud.database()

exports.main = async (event, context) => {
  const collections = ['goods', 'orders', 'stalls', 'purchases', 'customers', 'locations', 'settings']
  const results = []
  
  for (const name of collections) {
    try {
      await db.createCollection(name)
      results.push({ name, status: 'created' })
    } catch (e) {
      if (e.errCode === -502001) { // 集合已存在
        results.push({ name, status: 'already_exists' })
      } else {
        results.push({ name, status: 'error', error: e.message })
      }
    }
  }
  
  return results
}
