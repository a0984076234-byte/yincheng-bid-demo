export type SourceDocumentBlock = {
  id: string;
  page: number;
  section: string;
  text: string;
  relatedRequirementIds: string[];
  relatedFactIds: string[];
  used: boolean;
};

export type ConfirmTreeItem = {
  id: string;
  label: string;
  kind: "folder" | "file";
  children?: ConfirmTreeItem[];
};

export const confirmProjectTree: ConfirmTreeItem[] = [
  {
    id: "project-root",
    label: "招标项目（演示）",
    kind: "folder",
    children: [
      {
        id: "tender-folder",
        label: "01_招标文件",
        kind: "folder",
        children: [
          { id: "tender-file", label: "招标文件（演示脱敏）.pdf", kind: "file" },
        ],
      },
      {
        id: "appendix-folder",
        label: "02_附件目录",
        kind: "folder",
        children: [
          { id: "appendix-index", label: "附件清单（演示）.xlsx", kind: "file" },
          { id: "appendix-format", label: "响应格式说明（演示）.docx", kind: "file" },
        ],
      },
    ],
  },
];

export const confirmKnowledgeTree: ConfirmTreeItem[] = [
  {
    id: "knowledge-root",
    label: "企业知识库",
    kind: "folder",
    children: [
      {
        id: "policy-folder",
        label: "制度库",
        kind: "folder",
        children: [
          { id: "policy-emergency", label: "应急与质量制度-002（演示）.docx", kind: "file" },
        ],
      },
      {
        id: "case-folder",
        label: "案例库",
        kind: "folder",
        children: [
          { id: "case-property", label: "综合园区服务案例-003（演示）.pdf", kind: "file" },
        ],
      },
      {
        id: "people-folder",
        label: "资质与人员",
        kind: "folder",
        children: [
          { id: "people-team", label: "项目团队配置-001（演示）.xlsx", kind: "file" },
          { id: "people-certificate", label: "企业资格证明-001（演示）.pdf", kind: "file" },
        ],
      },
      {
        id: "commitment-folder",
        label: "服务承诺函",
        kind: "folder",
        children: [
          { id: "commitment-response", label: "7×24小时服务承诺-004（演示）.docx", kind: "file" },
        ],
      },
    ],
  },
];

export const confirmSourceBlocks: SourceDocumentBlock[] = [
  {
    id: "source-project-info",
    page: 1,
    section: "第一章 采购项目基本信息",
    text: "项目名称：某大型综合物业服务项目（演示）。招标编号：DEMO-PROPERTY-2026-001。招标单位：某市属高校后勤服务中心（脱敏）。本文件仅用于产品演示，所有名称、编号和项目事实均已脱敏。",
    relatedRequirementIds: [],
    relatedFactIds: ["fact-project-name", "fact-tender-code", "fact-purchaser"],
    used: true,
  },
  {
    id: "source-package",
    page: 2,
    section: "第一章 采购项目基本信息",
    text: "本项目共划分一个服务包，投标人应对本包全部服务范围作完整响应，不得拆分或选择性响应。",
    relatedRequirementIds: [],
    relatedFactIds: ["fact-package"],
    used: true,
  },
  {
    id: "source-location",
    page: 4,
    section: "第二章 服务范围与期限",
    text: "服务地点位于南京市某区（演示数据），具体服务边界以采购人现场交底和合同附件为准。",
    relatedRequirementIds: [],
    relatedFactIds: ["fact-service-location"],
    used: true,
  },
  {
    id: "source-term",
    page: 5,
    section: "第二章 服务范围与期限",
    text: "服务期限为自合同生效之日起三十六个月。服务团队应在合同生效后按项目实施计划完成进场准备。",
    relatedRequirementIds: [],
    relatedFactIds: ["fact-service-term"],
    used: true,
  },
  {
    id: "source-deadline",
    page: 7,
    section: "第三章 投标文件递交",
    text: "投标截止时间：2026年9月10日09:30。逾期送达的投标文件，采购人将不予接收。",
    relatedRequirementIds: [],
    relatedFactIds: ["fact-deadline"],
    used: true,
  },
  {
    id: "source-qualification",
    page: 18,
    section: "第四章 投标人资格条件",
    text: "投标人应具备独立承担民事责任的能力，并提供有效的企业资格证明材料。资格证明材料应清晰、完整，并在投标有效期内保持可核验。",
    relatedRequirementIds: ["req-qualification"],
    relatedFactIds: [],
    used: true,
  },
  {
    id: "source-evaluation-note",
    page: 24,
    section: "第五章 评审说明",
    text: "评审委员会将结合响应文件的完整性、条理性和可执行性进行综合判断。本段为未被当前响应要求直接引用的演示原文。",
    relatedRequirementIds: [],
    relatedFactIds: [],
    used: false,
  },
  {
    id: "source-manager",
    page: 37,
    section: "第六章 项目团队要求",
    text: "拟派项目经理应具备物业服务项目管理经验，并提供相应任职或业绩证明。证明材料应能够支持项目经理的任职关系和类似项目经历。",
    relatedRequirementIds: ["req-manager"],
    relatedFactIds: [],
    used: true,
  },
  {
    id: "source-response",
    page: 42,
    section: "第七章 服务响应要求",
    text: "服务团队应提供7×24小时响应机制，突发事件首次响应时间不得超过30分钟。投标人应在服务方案中说明值守安排、事件登记和升级报告路径。",
    relatedRequirementIds: ["req-response"],
    relatedFactIds: ["fact-response-time"],
    used: true,
  },
  {
    id: "source-staffing",
    page: 58,
    section: "第八章 服务人员配置",
    text: "投标人应结合项目服务范围配置不少于12名服务人员，并明确项目负责人、客服、工程和秩序等岗位职责及协同关系。",
    relatedRequirementIds: ["req-staffing"],
    relatedFactIds: ["fact-staff-count"],
    used: true,
  },
  {
    id: "source-format",
    page: 63,
    section: "第九章 响应文件格式",
    text: "响应文件应按照采购文件规定的顺序编制，表格和附件应保持页码连续、名称一致。本段为用于演示回溯能力的未使用原文片段。",
    relatedRequirementIds: [],
    relatedFactIds: [],
    used: false,
  },
  {
    id: "source-emergency-quality",
    page: 71,
    section: "第十章 应急响应与质量保障",
    text: "投标文件应提交覆盖突发事件、服务质量检查和持续改进机制的完整方案。方案应明确事件分级、处置流程、质量检查频次、整改复核和持续改进闭环。",
    relatedRequirementIds: ["req-emergency-quality"],
    relatedFactIds: [],
    used: true,
  },
  {
    id: "source-supplement",
    page: 76,
    section: "第十一章 其他说明",
    text: "未尽事宜按照现行采购管理规定和合同约定执行。本段不作为当前已提取要求的直接依据，仅保留在脱敏演示原文中。",
    relatedRequirementIds: [],
    relatedFactIds: [],
    used: false,
  },
];
