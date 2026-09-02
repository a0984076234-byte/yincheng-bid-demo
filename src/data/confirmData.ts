export type SourceDocumentSegment = {
  id: string;
  text: string;
  relatedRequirementIds: string[];
  relatedFactIds: string[];
  used: boolean;
};

export type SourceDocumentTableRow = {
  id: string;
  label: string;
  segments: SourceDocumentSegment[];
};

export type SourceDocumentContent =
  | { kind: "heading"; id: string; level: 1 | 2; text: string }
  | { kind: "paragraph"; id: string; segments: SourceDocumentSegment[] }
  | { kind: "notice"; id: string; title: string; segments: SourceDocumentSegment[] }
  | { kind: "table"; id: string; headers?: [string, string]; rows: SourceDocumentTableRow[] };

export type SourceDocumentPage = {
  id: string;
  page?: number;
  pageLabel: string;
  section: string;
  layout: "cover" | "toc" | "document";
  title?: string;
  subtitle?: string;
  metadata?: SourceDocumentTableRow[];
  tocEntries?: Array<{ title: string; page: number }>;
  content: SourceDocumentContent[];
};

export type SourceDocumentAnchor = SourceDocumentSegment & {
  page: number;
  section: string;
};

export type ConfirmTreeItem = {
  id: string;
  label: string;
  kind: "folder" | "file";
  children?: ConfirmTreeItem[];
};

type SegmentLinks = {
  requirements?: string[];
  facts?: string[];
  used?: boolean;
};

function segment(id: string, text: string, links: SegmentLinks = {}): SourceDocumentSegment {
  return {
    id,
    text,
    relatedRequirementIds: links.requirements ?? [],
    relatedFactIds: links.facts ?? [],
    used: links.used ?? true,
  };
}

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

export const confirmSourcePages: SourceDocumentPage[] = [
  {
    id: "source-cover",
    pageLabel: "封面",
    section: "公开招标文件",
    layout: "cover",
    title: "某高校校区物业管理综合服务项目（演示）",
    subtitle: "公开招标文件（服务类）",
    metadata: [
      { id: "cover-project", label: "项目名称", segments: [segment("anchor-project-name", "某大型综合物业服务项目（演示）", { facts: ["fact-project-name"] })] },
      { id: "cover-code", label: "项目编号", segments: [segment("anchor-tender-code", "DEMO-PROPERTY-2026-001", { facts: ["fact-tender-code"] })] },
      { id: "cover-purchaser", label: "采 购 人", segments: [segment("anchor-purchaser", "某市属高校后勤服务中心（脱敏）", { facts: ["fact-purchaser"] })] },
      { id: "cover-agency", label: "代理机构", segments: [segment("cover-agency-value", "某采购代理机构（演示）")] },
    ],
    content: [],
  },
  {
    id: "source-toc",
    pageLabel: "目录",
    section: "目录",
    layout: "toc",
    title: "目 录",
    tocEntries: [
      { title: "第一章 投标邀请（招标公告）", page: 1 },
      { title: "第二章 投标人须知", page: 5 },
      { title: "第三章 采购需求", page: 29 },
      { title: "第四章 评标方法和标准", page: 83 },
      { title: "第五章 政府采购合同", page: 126 },
      { title: "第六章 投标文件格式", page: 168 },
    ],
    content: [],
  },
  {
    id: "source-page-1",
    page: 1,
    pageLabel: "1",
    section: "第一章 投标邀请（招标公告）",
    layout: "document",
    content: [
      { kind: "heading", id: "p1-h1", level: 1, text: "第一章 投标邀请（招标公告）" },
      { kind: "notice", id: "p1-notice", title: "项目概况", segments: [segment("p1-notice-text", "某高校校区物业管理综合服务项目的潜在投标人应在规定时间内获取招标文件，并于投标截止时间前递交投标文件。")] },
      { kind: "heading", id: "p1-h2", level: 2, text: "一、项目基本情况" },
      {
        kind: "table",
        id: "p1-project-table",
        rows: [
          { id: "p1-project", label: "1. 项目名称", segments: [segment("anchor-project-name-page", "某大型综合物业服务项目（演示）", { facts: ["fact-project-name"] })] },
          { id: "p1-code", label: "2. 项目编号", segments: [segment("anchor-tender-code-page", "DEMO-PROPERTY-2026-001", { facts: ["fact-tender-code"] })] },
          { id: "p1-purchaser", label: "3. 采购人", segments: [segment("anchor-purchaser-page", "某市属高校后勤服务中心（脱敏）", { facts: ["fact-purchaser"] })] },
        ],
      },
      { kind: "paragraph", id: "p1-summary", segments: [segment("p1-summary-text", "本项目采购内容为校区综合物业服务，包括客户服务、环境维护、设施巡检、秩序维护及应急保障等工作。投标人应对采购范围作出完整响应。") ] },
    ],
  },
  {
    id: "source-page-2",
    page: 2,
    pageLabel: "2",
    section: "第一章 投标邀请（招标公告）",
    layout: "document",
    content: [
      { kind: "heading", id: "p2-h2", level: 2, text: "二、项目分包及响应范围" },
      { kind: "paragraph", id: "p2-package", segments: [segment("anchor-package", "本项目划分为第 1 包。投标人应对本包全部服务范围作完整响应，不得拆分或选择性响应。", { facts: ["fact-package"] })] },
      { kind: "table", id: "p2-package-table", headers: ["包别", "主要服务内容"], rows: [
        { id: "p2-package-row", label: "第 1 包", segments: [segment("p2-package-service", "综合物业管理、设施设备巡检、客户服务、秩序维护和应急保障") ] },
      ] },
      { kind: "paragraph", id: "p2-note", segments: [segment("p2-note-text", "投标人参加本项目投标时，应按照招标文件要求分别编制资格证明、商务响应和技术服务方案。") ] },
    ],
  },
  {
    id: "source-page-4",
    page: 4,
    pageLabel: "4",
    section: "第一章 投标邀请（招标公告）",
    layout: "document",
    content: [
      { kind: "heading", id: "p4-h2", level: 2, text: "三、采购需求概述" },
      { kind: "paragraph", id: "p4-location", segments: [segment("anchor-service-location", "服务地点位于南京市某区（演示数据），具体服务边界以采购人现场交底、建筑清单及合同附件为准。", { facts: ["fact-service-location"] })] },
      { kind: "paragraph", id: "p4-scope", segments: [segment("p4-scope-text", "服务范围涵盖教学办公区域、公共活动区域及配套设施。投标人应充分踏勘现场，并结合人员流量和设施运行特点编制服务方案。") ] },
      { kind: "notice", id: "p4-note", title: "特别说明", segments: [segment("p4-note-text", "本页内容为脱敏演示文本，地点、面积和建筑名称均不对应真实项目。") ] },
    ],
  },
  {
    id: "source-page-5",
    page: 5,
    pageLabel: "5",
    section: "第二章 投标人须知",
    layout: "document",
    content: [
      { kind: "heading", id: "p5-h1", level: 1, text: "第二章 投标人须知" },
      { kind: "heading", id: "p5-h2", level: 2, text: "一、投标人须知前附表" },
      { kind: "table", id: "p5-term-table", headers: ["条款名称", "内容、说明与要求"], rows: [
        { id: "p5-term", label: "合同履行期限", segments: [segment("anchor-service-term", "自合同生效之日起 36 个月。合同按年度考核，考核合格后继续履行下一年度服务。", { facts: ["fact-service-term"] })] },
        { id: "p5-joint", label: "联合体投标", segments: [segment("p5-joint-text", "本项目不接受联合体投标。") ] },
        { id: "p5-site", label: "现场考察", segments: [segment("p5-site-text", "不统一组织，投标人可自行踏勘现场并承担相关费用。") ] },
      ] },
    ],
  },
  {
    id: "source-page-7",
    page: 7,
    pageLabel: "7",
    section: "第二章 投标人须知",
    layout: "document",
    content: [
      { kind: "heading", id: "p7-h2", level: 2, text: "二、投标文件的递交" },
      { kind: "table", id: "p7-deadline-table", headers: ["事项", "时间及要求"], rows: [
        { id: "p7-deadline", label: "投标截止时间", segments: [segment("anchor-deadline", "2026 年 9 月 10 日 09:30。逾期上传或者未按要求加密的投标文件不予接收。", { facts: ["fact-deadline"] })] },
        { id: "p7-opening", label: "开标方式", segments: [segment("p7-opening-text", "通过电子招标采购交易系统在线开标，投标人应按平台通知完成解密。") ] },
      ] },
      { kind: "paragraph", id: "p7-procedure", segments: [segment("p7-procedure-text", "投标人应合理安排文件制作、签章、加密和上传时间，因网络或设备原因造成未能按时提交的，责任由投标人自行承担。") ] },
    ],
  },
  {
    id: "source-page-18",
    page: 18,
    pageLabel: "18",
    section: "第二章 投标人须知",
    layout: "document",
    content: [
      { kind: "heading", id: "p18-h2", level: 2, text: "六、投标人的资格条件" },
      { kind: "paragraph", id: "p18-qualification", segments: [segment("anchor-qualification", "投标人应具备独立承担民事责任的能力，并提供有效的企业资格证明材料。资格证明材料应清晰、完整，并在投标有效期内保持可核验。", { requirements: ["req-qualification"] })] },
      { kind: "paragraph", id: "p18-credit", segments: [segment("p18-credit-text", "投标人不得被列入失信被执行人、重大税收违法失信主体或者政府采购严重违法失信行为记录名单。") ] },
      { kind: "notice", id: "p18-note", title: "材料要求", segments: [segment("p18-note-text", "资格证明文件应按投标文件格式要求编排，并加盖投标人电子印章。") ] },
    ],
  },
  {
    id: "source-page-24",
    page: 24,
    pageLabel: "24",
    section: "第二章 投标人须知",
    layout: "document",
    content: [
      { kind: "heading", id: "p24-h2", level: 2, text: "九、评审说明" },
      { kind: "paragraph", id: "p24-unused", segments: [segment("anchor-unused-evaluation", "评审委员会将结合投标文件的完整性、条理性和可执行性进行综合判断；文字表述不清或者前后矛盾的内容，可能要求投标人作出澄清。", { used: false })] },
      { kind: "paragraph", id: "p24-normal", segments: [segment("p24-normal-text", "澄清内容不得超出投标文件的范围或者改变投标文件的实质性内容。") ] },
    ],
  },
  {
    id: "source-page-37",
    page: 37,
    pageLabel: "37",
    section: "第三章 采购需求",
    layout: "document",
    content: [
      { kind: "heading", id: "p37-h1", level: 1, text: "第三章 采购需求" },
      { kind: "heading", id: "p37-h2", level: 2, text: "四、项目管理团队要求" },
      { kind: "paragraph", id: "p37-manager", segments: [segment("anchor-manager", "拟派项目经理应具备物业服务项目管理经验，并提供相应任职或业绩证明。证明材料应能够支持项目经理的任职关系和类似项目经历。", { requirements: ["req-manager"] })] },
      { kind: "table", id: "p37-manager-table", headers: ["岗位", "主要职责"], rows: [
        { id: "p37-manager-row", label: "项目经理", segments: [segment("p37-manager-duty", "统筹服务计划、人员调度、质量检查、事件升级和采购人沟通。") ] },
        { id: "p37-supervisor-row", label: "专业主管", segments: [segment("p37-supervisor-duty", "负责各专业作业指导、日常检查和整改闭环。") ] },
      ] },
    ],
  },
  {
    id: "source-page-42",
    page: 42,
    pageLabel: "42",
    section: "第三章 采购需求",
    layout: "document",
    content: [
      { kind: "heading", id: "p42-h2", level: 2, text: "六、服务响应与值守要求" },
      { kind: "paragraph", id: "p42-response", segments: [segment("anchor-response", "服务团队应提供 7×24 小时响应机制，突发事件首次响应时间不得超过 30 分钟。", { requirements: ["req-response"], facts: ["fact-response-time"] }), segment("p42-response-follow", "投标人应在服务方案中说明值守安排、事件登记、现场处置和升级报告路径。") ] },
      { kind: "table", id: "p42-response-table", headers: ["事件级别", "响应要求"], rows: [
        { id: "p42-major", label: "重大事件", segments: [segment("p42-major-text", "立即报告项目经理和采购人联系人，启动专项应急处置流程。") ] },
        { id: "p42-general", label: "一般事件", segments: [segment("p42-general-text", "完成登记、派单、处置、回访和归档，形成闭环记录。") ] },
      ] },
    ],
  },
  {
    id: "source-page-58",
    page: 58,
    pageLabel: "58",
    section: "第三章 采购需求",
    layout: "document",
    content: [
      { kind: "heading", id: "p58-h2", level: 2, text: "九、服务人员配置" },
      { kind: "paragraph", id: "p58-staffing", segments: [segment("anchor-staffing", "投标人应结合项目服务范围配置不少于 12 名服务人员，并明确项目负责人、客服、工程和秩序等岗位职责及协同关系。", { requirements: ["req-staffing"], facts: ["fact-staff-count"] })] },
      { kind: "table", id: "p58-staffing-table", headers: ["岗位类别", "配置原则"], rows: [
        { id: "p58-service", label: "客户服务", segments: [segment("p58-service-text", "覆盖服务受理、工单流转、回访和满意度记录。") ] },
        { id: "p58-engineering", label: "工程巡检", segments: [segment("p58-engineering-text", "覆盖设施巡查、报修响应和运行记录。") ] },
        { id: "p58-order", label: "秩序维护", segments: [segment("p58-order-text", "覆盖重点区域巡查、出入管理和突发事件协同。") ] },
      ] },
    ],
  },
  {
    id: "source-page-63",
    page: 63,
    pageLabel: "63",
    section: "第三章 采购需求",
    layout: "document",
    content: [
      { kind: "heading", id: "p63-h2", level: 2, text: "十一、投标文件编制要求" },
      { kind: "paragraph", id: "p63-unused", segments: [segment("anchor-unused-format", "投标文件应按照招标文件规定的顺序编制，目录、正文、表格和附件应保持页码连续、名称一致，并便于评审委员会检索。", { used: false })] },
      { kind: "notice", id: "p63-format-note", title: "格式提示", segments: [segment("p63-format-note-text", "对同一事项的响应内容应保持一致，引用附件时应注明附件名称和所在页码。") ] },
    ],
  },
  {
    id: "source-page-71",
    page: 71,
    pageLabel: "71",
    section: "第三章 采购需求",
    layout: "document",
    content: [
      { kind: "heading", id: "p71-h2", level: 2, text: "十三、应急响应与质量保障" },
      { kind: "paragraph", id: "p71-emergency", segments: [segment("anchor-emergency-quality", "投标文件应提交覆盖突发事件、服务质量检查和持续改进机制的完整方案。方案应明确事件分级、处置流程、质量检查频次、整改复核和持续改进闭环。", { requirements: ["req-emergency-quality"] })] },
      { kind: "table", id: "p71-quality-table", headers: ["管理环节", "响应内容"], rows: [
        { id: "p71-event", label: "应急处置", segments: [segment("p71-event-text", "建立事件分级、人员召集、信息报送、现场处置和恢复评估机制。") ] },
        { id: "p71-quality", label: "质量检查", segments: [segment("p71-quality-text", "开展日常检查、专项检查和月度复盘，形成问题清单。") ] },
        { id: "p71-improvement", label: "持续改进", segments: [segment("p71-improvement-text", "对问题整改结果进行复核，并将有效措施纳入作业标准。") ] },
      ] },
    ],
  },
  {
    id: "source-page-76",
    page: 76,
    pageLabel: "76",
    section: "第三章 采购需求",
    layout: "document",
    content: [
      { kind: "heading", id: "p76-h2", level: 2, text: "十五、其他说明" },
      { kind: "paragraph", id: "p76-unused", segments: [segment("anchor-unused-supplement", "未尽事宜按照现行采购管理规定和合同约定执行。采购需求所列服务标准为最低要求，投标人可结合自身管理能力提出优化措施。", { used: false })] },
      { kind: "paragraph", id: "p76-close", segments: [segment("p76-close-text", "投标人提出的优化措施不得降低招标文件规定的服务标准，也不得附加采购人无法接受的条件。") ] },
    ],
  },
];

function pageSegments(page: SourceDocumentPage): SourceDocumentSegment[] {
  const metadataSegments = page.metadata?.flatMap((row) => row.segments) ?? [];
  const contentSegments = page.content.flatMap((content) => {
    if (content.kind === "heading") return [];
    if (content.kind === "table") return content.rows.flatMap((row) => row.segments);
    return content.segments;
  });
  return [...metadataSegments, ...contentSegments];
}

export const confirmSourceAnchors: SourceDocumentAnchor[] = confirmSourcePages.flatMap((page) => {
  if (page.page === undefined) return [];
  return pageSegments(page)
    .filter((item) => item.relatedRequirementIds.length || item.relatedFactIds.length || !item.used)
    .map((item) => ({ ...item, page: page.page as number, section: page.section }));
});
