import type { Doc } from '../types'

function ideaTexts(doc: Doc): string[] {
  return doc.nodes
    .filter((node) => node.kind === 'idea' && node.text.trim())
    .map((node) => node.text.trim())
}

function pick<T>(items: readonly T[]): T | undefined {
  if (items.length === 0) return undefined
  return items[Math.floor(Math.random() * items.length)]
}

// 本地“镜子”回复：只做映照、反问、整理，不给结论，不催决定
export function mirrorReply(doc: Doc, message: string): string {
  const texts = ideaTexts(doc)
  if (texts.length === 0) {
    return '画布上还没有圈。先双击空白处，写下一个你最近反复想到的词就好，不用组织语言。'
  }

  const first = pick(texts)
  const second = pick(texts.filter((text) => text !== first))

  if (/卡|迷茫|不知道|没方向|焦虑/.test(message)) {
    return second
      ? `先不急着找答案。我看着「${first}」和「${second}」并排放在这里，它们之间有哪一点是互相牵制的？说一句就够。`
      : `先不急着找答案。如果「${first}」只能保留一半，你会留下哪一半？`
  }

  if (/建议|下一步|怎么办|怎么做/.test(message)) {
    return `可以试一个很小的动作：用 5 分钟，为「${first}」写一句“如果只做一件最小的事，会是什么”。写完可以不做。`
  }

  if (/[？?]|吗$/.test(message)) {
    return `我听到你在问「${message.slice(0, 24)}」。先把它放回画布：这件事更接近「${first}」，还是更接近你还没写下来的另一个东西？`
  }

  return second
    ? `记下了。你刚说的这些，和画布上的「${first}」有什么关系？如果它和「${second}」只能连一条线，你会连哪一条？`
    : `记下了。它和「${first}」之间，是同一种渴望，还是两种不同的担心？`
}
