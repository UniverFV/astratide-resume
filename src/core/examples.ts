import type { Kind } from "./model.ts";
type Item = string | [title: string, date: string, place: string, body: string];
type Example = {
  name: string;
  role: string;
  contact: string;
  sections: [Kind, string, ...Item[]][];
};
export const examples: Record<string, Example> = {
  classic: {
    name: "芙宁娜",
    role: "品牌运营 · 演出与文化传播",
    contact: "枫丹廷　·　furina@example.invalid　·　furina.example.invalid",
    sections: [
      [
        "education",
        "教育背景",
        [
          "枫丹艺术学院 · 戏剧影视文学",
          "2020.09 – 2024.06",
          "文学学士｜辅修文化产业管理",
          "主修剧本写作、受众研究与演出营销。毕业作品《散场以后》记录了三家小剧场的观众社群。",
        ],
      ],
      [
        "work",
        "工作经历",
        [
          "欧庇克莱剧院 · 品牌运营专员",
          "2024.07 – 至今",
          "市场与观众发展部",
          "<ul><li>负责季度演出日历与订阅邮件，协调票务、舞美及演员团队，完成 16 部剧目的开票宣传。</li><li>梳理首次购票观众的 120 条咨询，将时长、字幕和视线遮挡信息前置到购票页。同类场次每百单咨询量从 14 次降至 9 次。</li></ul>",
        ],
      ],
      [
        "internship",
        "实习经历",
        [
          "蒸汽鸟文化周刊 · 视频编辑实习生",
          "2023.07 – 2023.12",
          "人物栏目",
          "独立完成选题提案、采访提纲和粗剪，跟拍灯光师与道具师，制作 8 期幕后短片。整理音乐授权和出镜同意记录，供后续重剪使用。",
        ],
      ],
      [
        "project",
        "策划案例",
        [
          "周四，第一次看戏",
          "2025.03 – 2025.05",
          "青年观众招募计划 · 项目统筹",
          "联合 4 家社区书店举办剧本围读，按渠道设置独立购票码。六场活动吸引 186 人参加，其中 52 人在活动后两周内首次购票。",
        ],
        [
          "一张票根的旅行",
          "2024.11",
          "剧院开放日 · 内容策划",
          "将舞台换景过程拆成五个导览站点，编写志愿者讲解卡和亲子版折页，依据首场反馈缩短两处排队动线。",
        ],
      ],
      [
        "skill",
        "专业能力",
        "<strong>内容制作</strong>　采访写作、分镜脚本、Premiere 剪辑与字幕校对</p><p><strong>运营分析</strong>　Excel 数据透视表、渠道归因、观众问卷设计",
      ],
    ],
  },
  academic: {
    name: "爱莉希雅",
    role: "计算机视觉与人机交互 · 博士申请",
    contact: "绘世学院　/　elysia@example.invalid　/　elysia.example.invalid",
    sections: [
      [
        "education",
        "教育经历",
        [
          "绘世学院 · 人工智能硕士",
          "2023.09 – 2026.06",
          "视觉计算实验室",
          "研究方向为交互式图像分割与标注者行为建模。学位论文探讨纠错提示对精细边界标注的影响。",
        ],
        [
          "逐火大学 · 计算机科学学士",
          "2019.09 – 2023.06",
          "计算学部",
          "核心课程包括概率统计、图像处理、最优化方法和实验心理学。",
        ],
      ],
      [
        "research",
        "研究项目",
        [
          "面向半透明物体的交互式分割",
          "2024.02 – 2026.03",
          "课题负责人 · 模型训练与评估",
          "<ul><li>建立含 1,800 幅静物图像的双人标注集，按拍摄场景划分训练集与测试集，避免相邻帧泄漏。</li><li>在 PyTorch 中实现点击距离图编码，对比固定提示与误差区域采样。在相同五次点击预算下，测试集平均 IoU 从 0.81 提高至 0.85。</li><li>按反光程度分组复核失败案例，公开组内实验配置、随机种子和评价脚本。</li></ul>",
        ],
        [
          "标注界面的不确定性提示",
          "2023.10 – 2024.06",
          "交互研究组 · 实验设计",
          "制作两版原型，邀请 24 名参与者完成交叉实验并平衡任务顺序。记录修订用时、遗漏边界和主观负担，发现持续高亮会干扰低对比度区域判断。",
        ],
      ],
      [
        "publication",
        "学术交流",
        "<strong>口头报告</strong>　从点击轨迹看分割纠错策略，绘世学院研究生论坛，2025 年 11 月。</p><p><strong>研究海报</strong>　透明材质的边界分歧，逐火视觉计算暑期学校，2024 年 8 月。",
      ],
      [
        "work",
        "教学服务",
        [
          "机器学习基础 · 课程助教",
          "2025 春季",
          "绘世学院",
          "为 48 名学生设计类别不平衡实验，编写混淆矩阵与阈值选择练习，主持四次代码答疑。",
        ],
      ],
      [
        "skill",
        "研究工具",
        "Python、OpenCV、PyTorch 训练与可视化；R 混合效应模型、Bootstrap 置信区间；LaTeX 排版。",
      ],
      [
        "award",
        "荣誉",
        "绘世学院跨学科研究资助（2025）　·　逐火大学优秀毕业设计（2023）",
      ],
    ],
  },
  tech: {
    name: "丹恒",
    role: "嵌入式软件工程师 | 机器人运动控制",
    contact: "罗浮　·　danheng@example.invalid　·　code.example.invalid/dh",
    sections: [
      [
        "skill",
        "技术栈",
        "<strong>固件</strong>　C / C++、STM32、FreeRTOS、CAN 总线、编码器采样</p><p><strong>调试</strong>　示波器、逻辑分析仪、GDB；用 Python 编写日志回放与回归脚本",
      ],
      [
        "work",
        "研发经历",
        [
          "工造司机器人 · 嵌入式开发",
          "2023.08 – 至今",
          "仓储移动平台组",
          "<ul><li>维护差速底盘控制板。将串口日志移出速度环，改为 DMA 异步发送，在满负载台架上将控制周期最大抖动从 210 μs 降至 48 μs。</li><li>为 3 款驱动器统一故障码与状态机，补齐掉线、复位和急停恢复测试，在夜间构建中自动运行 36 个用例。</li></ul>",
        ],
      ],
      [
        "project",
        "工程项目",
        [
          "窄巷搬运车低速跟踪",
          "2025 Q1 – Q3",
          "底盘控制负责人",
          "根据编码器记录辨识电机死区，加入速度前馈和积分限幅。以同一载荷重复跑线 30 次，直线段横向误差中位数由 4.2 cm 降至 2.6 cm。",
        ],
        [
          "传感器时间同步工具",
          "2024 Q2",
          "ROS 2 节点与测试夹具",
          "对齐轮速计与惯性测量单元的时间戳，记录丢帧和时钟漂移。搭建离线回放工具，使定位组可在无实车条件下复现转弯漂移。",
        ],
        [
          "板卡升级与回滚验证",
          "2023 Q4",
          "固件维护",
          "为双分区升级流程补充断电恢复检查。在写入、校验和切换分区三个阶段模拟中断，定位一次版本标记提前更新的问题，修复后完成 120 轮断电重启测试。",
        ],
      ],
      [
        "internship",
        "实习",
        [
          "星槎自动化 · 测试实习生",
          "2022.07 – 2022.10",
          "产线设备部",
          "编写串口自检程序和接线检查表，将人工逐项核对改为扫码生成板卡测试记录。",
        ],
      ],
      [
        "education",
        "教育",
        [
          "罗浮理工大学 · 自动化",
          "2019 – 2023",
          "工学学士",
          "主修自动控制原理、数字信号处理与微机接口。毕业设计为双轮平台速度闭环控制器。",
        ],
      ],
    ],
  },
  modern: {
    name: "卡芙卡",
    role: "商业分析师",
    contact: "星槎海 · kafka@example.invalid",
    sections: [
      [
        "custom",
        "分析方向",
        "关注零售会员行为与门店选址。擅长从交易明细中拆解增长来源，将分析结论转化为可验证的小规模试点。",
      ],
      [
        "work",
        "职业经历",
        [
          "星际商贸 · 高级分析师",
          "2024.04 至今",
          "市场战略组",
          "<ul><li>整合 42 家门店的交易、优惠券与库存记录，用 SQL 建立会员月度快照，统一线上线下复购口径。</li><li>分解客流、转化率和客单价，识别晚间缺货对销售的影响，推动 6 家试点门店调整补货班次。</li></ul>",
        ],
        [
          "长乐天零售 · 数据专员",
          "2021.07 – 2024.03",
          "经营分析部",
          "搭建 Power BI 区域经营看板，设置迟到订单的回补规则，将周报核对时间从半天缩短至 45 分钟。",
        ],
      ],
      [
        "project",
        "策略专题",
        [
          "沉睡会员召回",
          "2025 年秋",
          "实验设计与复盘",
          "按上次消费时间分层随机分组，保留不触达对照组。试验组 30 日复购率高出 2.4 个百分点，扣除券成本后仅保留两个盈利客群。",
        ],
        [
          "社区店选址复盘",
          "2024 年夏",
          "商圈研究",
          "用步行等时圈替代直线半径，叠加客流与既有门店的会员分布。回测 12 家新店的首季销售额，预测误差中位数由 19% 降至 14%，并标注施工路段的例外情形。",
        ],
      ],
      [
        "education",
        "教育经历",
        [
          "仙舟国际商学院",
          "2017 – 2021",
          "商业分析学士",
          "主修计量经济学、消费者心理与运筹学。",
        ],
      ],
      [
        "skill",
        "分析工具",
        "<strong>数据建模</strong></p><p>SQL 窗口函数、Python pandas、DAX 度量值</p><p><strong>商业研究</strong></p><p>同期群分析、价格敏感度、门店访谈",
      ],
      [
        "award",
        "团队贡献",
        "主持每月数据门诊，整理 18 个常见指标误用案例，供区域经理入职培训使用。</p><p>编写实验复盘模板，增加样本量、观察窗口与提前终止原因三项检查。",
      ],
    ],
  },

  minimal: {
    name: "Sunday",
    role: "Strategy Analyst | Financial Planning",
    contact: "Penacony  /  sunday@example.invalid  /  sunday.example.invalid",
    sections: [
      [
        "work",
        "Professional Experience",
        [
          "Strategy Analyst",
          "Jul 2023 – Present",
          "Oak Advisory, Penacony",
          "<ul><li>Built a five-year cash flow model for a regional hotel operator evaluating three lease renewals. Identified the occupancy rate each property needed to cover fixed costs.</li><li>Interviewed eight property managers to reconcile payroll forecasts with seasonal staffing plans. Presented two hiring scenarios to the finance director ahead of budget review.</li><li>Introduced a monthly variance report that separates changes in room rates from changes in occupancy across 14 properties.</li></ul>",
        ],
        [
          "Corporate Finance Intern",
          "Jun – Aug 2022",
          "Golden Hour Transit",
          "Reconciled ticket sales with bank deposits and traced recurring discrepancies to weekend settlement delays. Documented the reconciliation process for the next intake of interns.",
        ],
      ],
      [
        "project",
        "Selected Engagement",
        [
          "Rail Pass Pricing Review",
          "Spring 2025",
          "Oak Advisory | Analyst",
          "Compared ticket purchases across six commuter routes. Modeled the impact of a weekday pass on fare revenue and recommended a two-route pilot with a cap on discounted trips.",
        ],
      ],
      [
        "education",
        "Education",
        [
          "Paperfold University",
          "May 2023",
          "B.A. in Economics, minor in Statistics",
          "Senior thesis on how changes in train frequency affect retail foot traffic. Coursework included corporate finance, econometrics and industrial organization.",
        ],
      ],
      [
        "skill",
        "Skills & Interests",
        "<strong>Analysis</strong> — Excel financial modeling, Power Query, SQL and scenario analysis</p><p><strong>Community</strong> — Volunteer treasurer for a chamber choir of 35 singers",
      ],
    ],
  },
  business: {
    name: "薇薇安",
    role: "区域运营经理 · 连锁服务与项目交付",
    contact: "新艾利都　|　vivian@example.invalid",
    sections: [
      [
        "custom",
        "职业概要",
        "七年连锁服务运营经验，负责新店筹建、供应商管理与一线培训。现带领 6 人区域团队，支持 18 家直营网点的日常经营。",
      ],
      [
        "work",
        "职业经历",
        [
          "星环生活服务 · 区域运营经理",
          "2022.10 — 至今",
          "新艾利都 · 东区",
          "<ul><li>负责年度费用预算与月度经营会议，按门店成熟度拆分人效和履约指标，为三家新店建立开业后 90 天跟踪计划。</li><li>整合分散的设备维保合同，在保留紧急响应条款的前提下，年度固定服务费较上年减少 8%。</li></ul>",
        ],
        [
          "六分街百货 · 营运主管",
          "2019.07 — 2022.09",
          "顾客服务中心",
          "从轮岗管培生晋升为主管，安排 24 人轮班。根据半小时客流调整午间班次，高峰平均等候时间由 11 分钟降至 7 分钟。",
        ],
      ],
      [
        "project",
        "重点项目",
        [
          "新店开业协同机制",
          "2025.01 — 2025.08",
          "项目经理｜工程、采购、人力与财务",
          "把开业准备拆为 38 个验收节点，明确责任人和逾期升级路径。提前安排消防复查与试营业演练，四家门店均按计划开业。",
        ],
        [
          "客诉闭环改造",
          "2023.05 — 2023.12",
          "业务负责人",
          "抽查 300 份历史工单，统一退换与补偿权限。引入每周复核后，跨店工单的平均结案时间从 3.6 天缩短到 2.1 天。",
        ],
      ],
      [
        "education",
        "教育及进修",
        [
          "新艾利都商学院 · 工商管理",
          "2015 — 2019",
          "管理学学士",
          "主修服务运营、管理会计与组织行为学。2024 年完成集团内部区域经理培养计划。",
        ],
      ],
      [
        "skill",
        "管理工具",
        "预算滚动预测　/　项目关键路径　/　供应商评分卡　/　Excel 与 Power Query",
      ],
    ],
  },
  campus: {
    name: "流萤",
    role: "飞行控制算法助理 · 2027 届本科生",
    contact: "格拉默　·　firefly@example.invalid　·　可连续实习 5 个月",
    sections: [
      [
        "education",
        "教育背景",
        [
          "格拉默工程学院",
          "2023.09 – 2027.06（预计）",
          "飞行器设计与工程 · 本科",
          "平均学分绩点 3.72 / 4.00，专业排名 9 / 86。主修飞行力学、自动控制原理、数值计算与空气动力学。",
        ],
      ],
      [
        "research",
        "实验室实践",
        [
          "室内巡检无人机悬停评估",
          "2025.10 – 2026.05",
          "智能控制实验室 · 本科助研",
          "<ul><li>在 Gazebo 中搭建仓库走廊场景，使用 PX4 软件在环仿真记录不同传感器噪声下的位置估计结果。</li><li>编写 Python 脚本对齐日志，统计 40 组试验的稳态误差与超调量，发现两组异常源于坐标系转换。</li></ul>",
        ],
      ],
      [
        "project",
        "课程设计",
        [
          "小型滑翔机纵向稳定性分析",
          "2025 春",
          "四人小组 · 建模与汇报",
          "用 MATLAB 计算不同重心位置下的特征根，将仿真曲线与风洞测量趋势对照，负责答辩中的误差分析。",
        ],
      ],
      [
        "custom",
        "校园活动",
        [
          "航模社 · 器材组组长",
          "2024 – 2025",
          "学生社团",
          "建立电池借还和定期检查台账，为 32 名新成员讲解场地规范与飞行前检查。",
        ],
      ],
      [
        "award",
        "竞赛与荣誉",
        "格拉默工程学院飞行仿真挑战赛二等奖</p><p>2026 · 团队日志分析</p><p>院级学业奖学金</p><p>2024、2025 学年",
      ],
      [
        "skill",
        "实践技能",
        "<strong>建模与仿真</strong></p><p>MATLAB / Simulink、Gazebo、PX4 SITL</p><p><strong>数据处理</strong></p><p>Python、NumPy、Matplotlib</p><p><strong>语言</strong></p><p>可阅读英文飞控文档并整理实验记录",
      ],
    ],
  },
  creative: {
    name: "知更鸟",
    role: "音乐人 / 视觉设计师",
    contact: "匹诺康尼　robin@example.invalid",
    sections: [
      [
        "project",
        "精选作品",
        [
          "《折光》现场音乐会",
          "2026.04",
          "艺术指导 · 主唱",
          "把七首歌曲拆成黎明、正午和夜航三个篇章。用 Blender 制作循环舞台影像，按乐队排练录音标记 42 个灯光与画面切换点。",
        ],
        [
          "声音明信片",
          "2025.08",
          "声音采集 · 交互设计",
          "沿城市电车线采集环境声，剪成 12 段立体声短作。用 Figma 制作试听地图，根据听众反馈增加文字描述和键盘导航。",
        ],
        [
          "候鸟来信",
          "2024.12",
          "唱片装帧",
          "将四轨人声的波形转成封套纹理，完成歌词册、印刷打样和流媒体封面三套交付。",
        ],
      ],
      [
        "work",
        "合作经历",
        [
          "谐乐工作室",
          "2024 至今",
          "自由视觉设计师",
          "为独立乐队制作巡演视觉，建立横版舞台屏、竖版预告与方形封面的统一版式规范，交付两季演出物料。",
        ],
        [
          "白夜剧场",
          "2023 夏",
          "舞台影像实习",
          "测量纱幕投影的可视范围，按最远座位的观看距离调大歌词字号，整理巡演用的投影校准片与播放清单。",
        ],
      ],
      [
        "education",
        "学习经历",
        [
          "折纸大学 · 音乐表演",
          "2020 – 2024",
          "艺术学学士",
          "主修声乐与合唱编配，辅修视觉传播。毕业展以六声道装置呈现校园声景。",
        ],
      ],
      [
        "skill",
        "作品集",
        "robin.example.invalid</p><p>含现场录像、创作手记与平面作品选。",
      ],
      [
        "award",
        "创作工具",
        "<strong>音频</strong></p><p>Logic Pro、多轨录音与人声编辑</p><p><strong>视觉</strong></p><p>Illustrator、Blender、Figma</p><p><strong>舞台</strong></p><p>投影测试、走台记录与现场影像播放",
      ],
    ],
  },
  personal: {
    name: "昔涟",
    role: "数字档案专员 · 文化遗产保护",
    contact: "翁法罗斯　·　cyrene@example.invalid",
    sections: [
      [
        "education",
        "教育背景",
        [
          "忆庭人文学院 · 数字人文",
          "2021 – 2024",
          "文学硕士",
          "主修档案描述、口述史方法和数字保存，学位项目聚焦河谷聚落的地名变迁。",
        ],
      ],
      [
        "work",
        "馆藏工作",
        [
          "千年档案馆 · 数字化专员",
          "2024.08 至今",
          "特藏部",
          "为 1,260 件手稿建立馆藏编号与扫描件映射，区分长期保存母版与公开浏览副本。使用 SHA-256 校验清单定期核对文件完整性。",
        ],
      ],
      [
        "project",
        "数字策展",
        [
          "消失的渡口",
          "2025.03 – 2025.11",
          "口述史专题 · 编目与策展",
          "整理 36 段访谈，按授权范围标注公开片段。用 QGIS 对照老地图与现有河道，制作可按年代检索的线上展览。",
        ],
        [
          "书信索引",
          "2023 秋",
          "研究助理",
          "用 OpenRefine 合并人名异写，保留原始著录和修订依据，交由馆员复核后发布检索表。",
        ],
        [
          "老相册的第二份目录",
          "2022 冬",
          "馆校合作",
          "为 280 张未标年代的照片建立线索表，交叉核查建筑变迁与背面题记。对无法确认的拍摄时间记录日期区间和证据等级。",
        ],
      ],
      [
        "skill",
        "专业技能",
        "Dublin Core 元数据、TEI XML、OpenRefine、QGIS、Python 批量校验",
      ],
      [
        "award",
        "公共服务",
        "为社区志愿者开设三次家庭照片整理工作坊，编写扫描、命名与异地备份指南。",
      ],
    ],
  },
};
