# -*- coding: utf-8 -*-
"""中土战线：程序化生成 4 个低模棋子 GLB（含基础贴图）—— 第二版造型"""
import os
import numpy as np
import trimesh
from PIL import Image, ImageDraw, ImageFilter
from trimesh.transformations import rotation_matrix

目录 = r'C:\pycharm代码\中土战线3D'
贴图目录 = os.path.join(目录, 'assets', 'textures')
os.makedirs(贴图目录, exist_ok=True)


# ---------------- 贴图 ----------------
def 贴图(名, 基色, 尺寸=512):
    rng = np.random.default_rng(abs(hash(名)) % 2**32)
    噪 = rng.normal(0, 1, (尺寸, 尺寸))
    蒙 = np.zeros((尺寸, 尺寸), dtype='float32')
    for 尺, 权 in ((16, 1.0), (8, 0.9), (4, 0.7)):
        n = rng.normal(0, 1, (尺, 尺))
        n = (n - n.min()) / (np.ptp(n) + 1e-9)
        放大 = np.array(Image.fromarray((n * 255).astype('uint8')).resize((尺寸, 尺寸)))
        蒙 += (放大.astype('float32') - 128) * 权
    蒙 = 蒙 / (np.std(蒙) + 1e-9) * 14.0
    蒙 += np.linspace(-7, 10, 尺寸)[:, None]
    基 = np.array(基色, dtype='float32')
    图 = np.clip(基[None, None, :] + 蒙[:, :, None] * 0.9, 0, 255).astype('uint8')
    img = Image.fromarray(图, 'RGB')
    dr = ImageDraw.Draw(img, 'RGBA')
    for _ in range(30):
        x, y = rng.integers(0, 尺寸, 2)
        pts = [(x, y)]
        for _ in range(4):
            x += int(rng.integers(-40, 40)); y += int(rng.integers(-46, 46))
            pts.append((x, y))
        dr.line(pts, fill=(0, 0, 0, 22), width=1)
    img.filter(ImageFilter.GaussianBlur(0.5)).save(os.path.join(贴图目录, 名 + '.png'))
    return img


# ---------------- 基础形体 ----------------
def 柱(r, 高, z, 段=18, 缩口=1.0):
    m = trimesh.creation.cylinder(radius=r, height=高, sections=段)
    m.apply_translation([0, 0, 高 / 2])
    m.apply_scale([1, 1, 1])
    m.apply_translation([0, 0, z])
    return m


def 锥(r, 高, z, 段=18):
    m = trimesh.creation.cone(radius=r, height=高, sections=段)
    m.apply_translation([0, 0, 高 / 2])
    m.apply_translation([0, 0, z])
    return m


def 球(r, 位置, 压=1.0, 细分=2):
    m = trimesh.creation.icosphere(subdivisions=细分, radius=r)
    m.apply_scale([1, 1, 压])
    m.apply_translation(位置)
    return m


def 方尺寸(x, y, z, 位置, 转=None):
    m = trimesh.creation.box(extents=[x, y, z])
    if 转 is not None:
        m.apply_transform(转)
    m.apply_translation(位置)
    return m


def 斜柱(r, 长, 起点, 角, 轴='x'):
    轴向量 = {'x': [1, 0, 0], 'y': [0, 1, 0], 'z': [0, 0, 1]}[轴]
    m = trimesh.creation.cylinder(radius=r, height=长, sections=12)
    m.apply_transform(rotation_matrix(角, 轴向量))
    m.apply_translation(起点)
    return m


def 弧(主径, 细径, 角度=np.pi):
    """生成一段圆弧（默认半环），弧面在 XZ 平面，开口朝 -X"""
    n, m_ = 34, 10
    us = np.linspace(-角度 / 2, 角度 / 2, n)
    vs = np.linspace(0, 2 * np.pi, m_, endpoint=False)
    顶点 = []
    for u in us:
        cx, cz = 主径 * np.sin(u), 主径 * np.cos(u)
        nx, nz = np.sin(u), np.cos(u)
        for v in vs:
            顶点.append([cx + 细径 * np.cos(v) * nx,
                         细径 * np.sin(v),
                         cz + 细径 * np.cos(v) * nz])
    顶点 = np.array(顶点)
    面 = []
    for i in range(n - 1):
        for j in range(m_):
            a = i * m_ + j
            b = i * m_ + (j + 1) % m_
            c = (i + 1) * m_ + (j + 1) % m_
            d = (i + 1) * m_ + j
            面 += [[a, b, c], [a, c, d]]
    return trimesh.Trimesh(vertices=顶点, faces=np.array(面), process=True)


def 导出(部件, 贴图图, 名):
    合并 = trimesh.util.concatenate(部件)
    合并.apply_transform(rotation_matrix(-np.pi / 2, [1, 0, 0]))   # Z-up -> Y-up
    合并.apply_translation([0, -合并.vertices[:, 1].min(), 0])      # 落地，底面 y=0
    v = 合并.vertices
    uv = np.zeros((len(v), 2))
    uv[:, 0] = np.arctan2(v[:, 2], v[:, 0]) / (2 * np.pi) + 0.5
    uv[:, 1] = (v[:, 1] - v[:, 1].min()) / (np.ptp(v[:, 1]) + 1e-9)
    合并.visual = trimesh.visual.TextureVisuals(uv=uv, image=贴图图)
    sc = trimesh.Scene()
    sc.add_geometry(合并, geom_name=名)
    p = os.path.join(目录, 'assets', 名 + '.glb')
    sc.export(p)
    print(f'{名:8s} 顶点 {len(合并.vertices):4d}  {os.path.getsize(p)/1024:6.1f} KB')


# ---------------- 1 林语弓手 ----------------
皮 = 贴图('body_archer', (150, 178, 132))
弓身 = 弧(0.30, 0.020)
弓身.apply_transform(rotation_matrix(np.pi / 2, [0, 0, 1]))
弓身.apply_transform(rotation_matrix(np.pi / 2, [1, 0, 0]))
弓身.apply_translation([0.20, 0, 0.86])
部件 = [
    锥(0.225, 0.46, 0.00),                       # 裙摆
    柱(0.135, 0.36, 0.44),                       # 躯干
    球(0.155, [0, 0, 0.80], 0.85),               # 肩
    球(0.110, [0, 0, 0.92]),                     # 头
    锥(0.190, 0.36, 0.84),                       # 兜帽
    斜柱(0.030, 0.40, [0.13, 0.02, 0.70], 0.5, 'z'),   # 持弓手
    弓身,
    方尺寸(0.012, 0.012, 0.62, [0.205, 0.0, 0.86]),    # 弓弦
    斜柱(0.048, 0.34, [-0.16, -0.13, 0.66], 0.45, 'y'),  # 箭袋
]
导出(部件, 皮, 'archer')

# ---------------- 2 铁炉守备 ----------------
皮 = 贴图('body_guard', (188, 166, 128))
盾 = 方尺寸(0.34, 0.055, 0.40, [-0.17, -0.24, 0.52])
盾边 = [方尺寸(0.05, 0.03, 0.40, [-0.17, -0.275, 0.52]),
        方尺寸(0.34, 0.03, 0.05, [-0.17, -0.275, 0.70])]
部件 = [
    锥(0.265, 0.30, 0.00),
    柱(0.245, 0.36, 0.28, 16),                   # 桶身
    球(0.115, [0.245, 0, 0.60]),                 # 左肩甲
    球(0.115, [-0.245, 0, 0.60]),                # 右肩甲
    球(0.145, [0, 0.01, 0.72]),                  # 头
    锥(0.165, 0.26, 0.76),                       # 头盔
    斜柱(0.045, 0.26, [0.16, -0.02, 0.92], -0.75, 'y'),  # 左角
    斜柱(0.045, 0.26, [-0.16, -0.02, 0.92], 0.75, 'y'),  # 右角
    锥(0.115, 0.22, 0.50),                       # 胡须（朝上锥盖住下半脸）
    盾, *盾边,
    斜柱(0.030, 0.52, [0.30, 0.02, 0.60], 0.35, 'z'),    # 锤柄
    方尺寸(0.10, 0.20, 0.14, [0.37, 0.02, 0.84]),        # 锤头
]
导出(部件, 皮, 'guard')

# ---------------- 3 灰袍游侠 ----------------
皮 = 贴图('body_ranger', (158, 168, 188))
部件 = [
    锥(0.300, 0.80, 0.00),                       # 斗篷
    锥(0.165, 0.34, 0.72),                       # 兜帽
    球(0.100, [0, 0.02, 0.80], 0.95),            # 头部轮廓
    方尺寸(0.10, 0.34, 0.06, [0.02, 0.20, 0.62], rotation_matrix(0.35, [1, 0, 0])),  # 肩带
    斜柱(0.028, 0.36, [0.20, 0.05, 0.58], 0.30, 'z'),    # 手
    方尺寸(0.045, 0.045, 0.66, [0.24, -0.14, 0.60]),     # 剑身
    方尺寸(0.16, 0.045, 0.05, [0.24, -0.14, 0.28]),      # 剑格
    球(0.032, [0.24, -0.14, 0.24]),                      # 剑柄球
]
导出(部件, 皮, 'ranger')

# ---------------- 4 荒原兽人 ----------------
皮 = 贴图('body_orc', (162, 136, 106))
部件 = [
    锥(0.265, 0.28, 0.00),
    球(0.285, [0, 0, 0.46], 1.05),               # 驼背躯干
    球(0.150, [0.27, 0, 0.62]),                  # 左肩
    球(0.150, [-0.27, 0, 0.62]),                 # 右肩
    球(0.170, [0, 0.03, 0.76]),                  # 头
    球(0.115, [0, 0.10, 0.66]),                  # 下颌
    斜柱(0.032, 0.13, [0.07, 0.16, 0.70], 0.35, 'y'),   # 獠牙
    斜柱(0.032, 0.13, [-0.07, 0.16, 0.70], -0.35, 'y'),
    斜柱(0.038, 0.78, [0.34, 0, 0.60], 0.28, 'z'),      # 斧柄
    方尺寸(0.075, 0.30, 0.30, [0.44, 0, 0.94]),         # 斧刃
    方尺寸(0.055, 0.10, 0.10, [0.36, 0, 0.94]),         # 斧背
]
导出(部件, 皮, 'orc')



