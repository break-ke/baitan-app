"""生成摆摊助手 tab bar 图标 (48x48 PNG)"""
import struct, zlib, os

def create_png(filename, r, g, b, shape='circle'):
    """创建一个 48x48 的简单 PNG 图标"""
    width, height = 48, 48
    
    # 创建一个简单的像素数据
    pixels = []
    cy, cx = height//2, width//2
    for y in range(height):
        row = b'\x00'  # filter byte
        for x in range(width):
            if shape == 'circle':
                dist = ((x - cx)**2 + (y - cy)**2) ** 0.5
                alpha = 255 if dist < 20 else 0
            else:
                alpha = 255
            # 稍微边缘抗锯齿
            if shape == 'circle':
                if 18 <= dist < 20:
                    alpha = int(255 * (20 - dist) / 2)
            row += struct.pack('BBBB', r, g, b, alpha)
        pixels.append(row)
    
    raw_data = b''.join(pixels)
    compressed = zlib.compress(raw_data)
    
    def write_chunk(chunk_type, data):
        c = chunk_type + data
        return struct.pack('>I', len(data)) + c + struct.pack('>I', zlib.crc32(c) & 0xffffffff)
    
    ihdr = struct.pack('>IIBBBBB', width, height, 8, 6, 0, 0, 0)  # 8bit RGBA
    
    png = b'\x89PNG\r\n\x1a\n'
    png += write_chunk(b'IHDR', ihdr)
    png += write_chunk(b'IDAT', compressed)
    png += write_chunk(b'IEND', b'')
    
    out_dir = r'D:\baitan-app\miniprogram\images'
    os.makedirs(out_dir, exist_ok=True)
    path = os.path.join(out_dir, filename)
    with open(path, 'wb') as f:
        f.write(png)
    print(f'Created: {path} ({os.path.getsize(path)} bytes)')

# 生成5个图标
icons = [
    ('tab-home.png', 217, 119, 6, 'circle'),      # 橙色首页
    ('tab-home-active.png', 217, 119, 6, 'circle'),
    ('tab-order.png', 217, 119, 6, 'circle'),      # 橙色收银
    ('tab-order-active.png', 217, 119, 6, 'circle'),
    ('tab-goods.png', 217, 119, 6, 'circle'),      # 橙色商品
    ('tab-goods-active.png', 217, 119, 6, 'circle'),
    ('tab-stall.png', 217, 119, 6, 'circle'),       # 橙色出摊
    ('tab-stall-active.png', 217, 119, 6, 'circle'),
    ('tab-profit.png', 217, 119, 6, 'circle'),      # 橙色统计
    ('tab-profit-active.png', 217, 119, 6, 'circle'),
]

for name, r, g, b, shape in icons:
    create_png(name, r, g, b, shape)

# 创建收款码占位图
placeholder = []
for y in range(200):
    row = b'\x00'
    for x in range(200):
        # 类似二维码的图案
        is_black = (x // 20 + y // 20) % 2 == 0 or (x % 40 < 10 and y % 40 < 10)
        if is_black:
            row += struct.pack('BBBB', 50, 50, 50, 255)
        else:
            row += struct.pack('BBBB', 255, 255, 255, 255)
    placeholder.append(row)

raw_data = b''.join(placeholder)
compressed = zlib.compress(raw_data)

def write_chunk(chunk_type, data):
    c = chunk_type + data
    return struct.pack('>I', len(data)) + c + struct.pack('>I', zlib.crc32(c) & 0xffffffff)

ihdr = struct.pack('>IIBBBBB', 200, 200, 8, 6, 0, 0, 0)
png = b'\x89PNG\r\n\x1a\n'
png += write_chunk(b'IHDR', ihdr)
png += write_chunk(b'IDAT', compressed)
png += write_chunk(b'IEND', b'')

out_dir = r'D:\baitan-app\miniprogram\images'
qr_path = os.path.join(out_dir, 'qrcode-placeholder.png')
with open(qr_path, 'wb') as f:
    f.write(png)
print(f'Created: {qr_path} ({os.path.getsize(qr_path)} bytes)')

print('All icons generated!')
