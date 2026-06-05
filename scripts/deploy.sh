#!/bin/bash
# ============================================================
# 摆摊助手 - 微信小程序上传脚本
# 用法: ./scripts/deploy.sh <版本号> [版本描述]
# 示例: ./scripts/deploy.sh 2.4.1 "按原型图重排出摊页面排版"
# ============================================================

set -e

PROJECT_DIR="$(cd "$(dirname "$0")/.." && pwd)"
cd "$PROJECT_DIR"

APPID="wxbc11aa71b7b2f20d"
KEY_FILE="/home/admin/.hermes/profiles/cio/cache/documents/doc_a58f016341b5_private.wxbc11aa71b7b2f20d (1).key"
VERSION="${1:-2.4.1}"
DESC="${2:-自动部署}"

echo "=== 摆摊助手 上传 v$VERSION ==="
echo "项目路径: $PROJECT_DIR"
echo "版本号: $VERSION"
echo "描述: $DESC"
echo ""

# 用 npx 运行 miniprogram-ci（已在 npm 缓存中）
# --use-cos 启用异步上传更稳定
# --enable-es6 转译 ES6 到 ES5
# --enable-minify 压缩代码
echo "开始构建并上传..."
npx -y miniprogram-ci upload \
  --pp "$PROJECT_DIR" \
  --pkp "$KEY_FILE" \
  --appid "$APPID" \
  --uv "$VERSION" \
  --ud "$DESC" \
  --enable-es6 true \
  --enable-minify true \
  --use-cos

echo ""
echo "=== 上传完成 ==="
echo "下一步: 扫码登录 mp.weixin.qq.com → 版本管理"
echo "找到 v$VERSION → 选为体验版 → 用手机扫码测试"
