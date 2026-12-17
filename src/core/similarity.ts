const STOP_WORDS = new Set([
  '的', '了', '和', '与', '我', '你', '他', '她', '它', '是', '在', '有', '就', '也', '不',
  '很', '想', '要', '一个', '一些', '这件', '那件', '事情', '什么', '怎么', '为什么', '吗',
  '吧', '呢', '啊', 'the', 'and', 'for', 'with', 'this', 'that', '人', '事',
])

const CONCEPTS: Record<string, string[]> = {
  收入: ['赚钱', '收入', '变现', '工资', '副业', '生意', '客户', '钱', '商业', '盈利', '卖'],
  创作: ['写作', '画画', '摄影', '视频', '内容', '博客', '设计', '音乐', '表达', '作品', '创作'],
  稳定: ['稳定', '安全', '保障', '风险', '铁饭碗', '踏实', '确定'],
  成长: ['学习', '成长', '能力', '技能', '练习', '进步', '读书', '课程', '经验'],
  自由: ['自由', '时间', '远程', '旅行', '独立', '不打卡', '灵活'],
  关系: ['朋友', '社交', '关系', '人脉', '家庭', '家人', '伴侣', '孩子', '同事'],
  健康: ['健康', '运动', '睡眠', '身体', '心理', '焦虑', '精力'],
  技术: ['编程', '代码', '技术', '开发', '产品', '工具', '软件', '算法'],
  城市: ['城市', '搬家', '旅行', '国外', '北京', '上海', '深圳', '回家'],
}

const CONCEPT_ENTRIES = Object.entries(CONCEPTS)

function conceptTags(text: string): string[] {
  const lower = text.toLowerCase()
  const tags: string[] = []
  for (const [concept, keywords] of CONCEPT_ENTRIES) {
    if (keywords.some((keyword) => lower.includes(keyword.toLowerCase()))) tags.push(concept)
  }
  return tags
}

// 英文按词、中文按单字 + 二元组切分，再补一层概念标签，弥补本地没有语义模型的缺陷
export function tokenize(text: string): Set<string> {
  const tokens = new Set<string>()
  const lower = text.toLowerCase()

  for (const word of lower.match(/[a-z0-9]+/g) ?? []) {
    if (!STOP_WORDS.has(word)) tokens.add(word)
  }

  const han = (lower.match(/[\u4e00-\u9fff]/g) ?? []).join('')
  for (let i = 0; i < han.length; i += 1) {
    const char = han[i]
    if (!STOP_WORDS.has(char)) tokens.add(char)
    if (i + 1 < han.length) tokens.add(han.slice(i, i + 2))
  }

  for (const tag of conceptTags(lower)) tokens.add(`#${tag}`)
  return tokens
}

export function dice(a: ReadonlySet<string>, b: ReadonlySet<string>): number {
  if (a.size === 0 || b.size === 0) return 0
  let shared = 0
  for (const token of a) if (b.has(token)) shared += 1
  return (2 * shared) / (a.size + b.size)
}

export function sharedConcepts(aText: string, bText: string): string[] {
  const a = new Set(conceptTags(aText))
  const b = new Set(conceptTags(bText))
  return [...a].filter((tag) => b.has(tag))
}

export function jaccard(a: ReadonlySet<string>, b: ReadonlySet<string>): number {
  if (a.size === 0 && b.size === 0) return 0
  let shared = 0
  for (const item of a) if (b.has(item)) shared += 1
  const union = a.size + b.size - shared
  return union === 0 ? 0 : shared / union
}
