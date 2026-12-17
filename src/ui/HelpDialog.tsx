interface Props {
  open: boolean
  onClose: () => void
}

const STEPS = [
  '双击画布任意空白处，画下一个圈，直接写想法。',
  '新圈会自动和中心的 Design Your Life 连一条线。',
  '从圈右侧的小圆点拖出一条线，连到另一个圈。',
  '点一下线可以选中它，按 Delete 删除画错的线。',
  '圈旁边的「关联 N」是它被连到的次数，数字越大，越值得多看一眼。',
  '点「让 AI 看看」，它会用另一种颜色的虚线提示可能的相关性；你可以接受、否决或不再提示。',
]

export function HelpDialog({ open, onClose }: Props) {
  if (!open) return null

  return (
    <div className="modal" role="dialog" aria-modal="true" aria-label="使用说明" onClick={onClose}>
      <div className="modal__card" onClick={(event) => event.stopPropagation()}>
        <h2>这里没有进度，只画不选也可以</h2>
        <p className="modal__lead">画布负责让可能性变多，AI 负责让相关性可见，决定永远由你自己做。</p>
        <p className="modal__lead">
          当前 AI 是本地启发式（关键词 / 概念 / 共同邻居），不联网、不上传画布内容。
        </p>
        <ol className="modal__steps">
          {STEPS.map((step) => (
            <li key={step}>{step}</li>
          ))}
        </ol>
        <div className="modal__keys">
          <span><kbd>双击</kbd> 建圈 / 编辑</span>
          <span><kbd>拖空白</kbd> 平移</span>
          <span><kbd>滚轮</kbd> 缩放</span>
          <span><kbd>Delete</kbd> 删除选中的圈 / 线</span>
          <span><kbd>Ctrl+Z</kbd> 撤销</span>
          <span><kbd>Home</kbd> 回到中心</span>
        </div>
        <p className="modal__privacy">所有内容只保存在这台电脑的浏览器里；导出 JSON 就是完整备份。</p>
        <button type="button" className="btn btn--primary" onClick={onClose}>
          开始
        </button>
      </div>
    </div>
  )
}
