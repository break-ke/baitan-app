// utils/util.js
const formatDate = (date) => {
  const d = date || new Date();
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
};

const formatTime = (date) => {
  const d = date || new Date();
  const h = String(d.getHours()).padStart(2, '0');
  const m = String(d.getMinutes()).padStart(2, '0');
  return `${h}:${m}`;
};

const formatDateTime = (date) => {
  return `${formatDate(date)} ${formatTime(date)}`;
};

// 计算利润
const calcProfit = (price, cost) => {
  price = Number(price) || 0;
  cost = Number(cost) || 0;
  return price - cost;
};

// 获取本周日期范围
const getWeekRange = () => {
  const now = new Date();
  const dayOfWeek = now.getDay() || 7; // 周日=7
  const monday = new Date(now);
  monday.setDate(now.getDate() - dayOfWeek + 1);
  const sunday = new Date(monday);
  sunday.setDate(monday.getDate() + 6);
  return {
    start: formatDate(monday),
    end: formatDate(sunday),
  };
};

// 获取本月日期范围
const getMonthRange = () => {
  const now = new Date();
  const start = new Date(now.getFullYear(), now.getMonth(), 1);
  const end = new Date(now.getFullYear(), now.getMonth() + 1, 0);
  return {
    start: formatDate(start),
    end: formatDate(end),
  };
};

module.exports = {
  formatDate,
  formatTime,
  formatDateTime,
  calcProfit,
  getWeekRange,
  getMonthRange,
};
