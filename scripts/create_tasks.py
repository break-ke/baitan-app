#!/usr/bin/env python3
import sys
sys.path.insert(0, '/home/admin/.hermes/hermes-agent')
from hermes_cli.kanban import kanban_create
import json

# Task 1
t1 = kanban_create(
    title='出摊页面位置选择弹窗bug - 点击选项关闭',
    body='bug: 点击出摊页面的"开始出摊"后，弹出位置选择弹窗。用户点击任何一个地方选项，弹窗直接关闭，无法选到位置。需要排查弹窗的点击事件处理逻辑，点击选项时应选中该位置并关闭弹窗，注意检查点击事件冒泡问题。',
    assignee='dev'
)
print('T1:', json.dumps(t1, ensure_ascii=False))

# Task 2
t2 = kanban_create(
    title='地图选位置不回显bug',
    body='bug: 点击地图选点后，在地图上选择了位置并确认，但返回出摊页面后，位置信息没有回显显示。排查wx.chooseLocation回调处理逻辑，确认选中位置后能正确显示到页面。',
    assignee='dev'
)
print('T2:', json.dumps(t2, ensure_ascii=False))
