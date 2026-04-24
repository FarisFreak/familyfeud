import { ANIMATION } from '~/config/projector'

export function useConfetti() {
  const startConfetti = () => {
    const container = document.createElement('div')
    container.className = 'confetti-container fixed inset-0 pointer-events-none z-[9999] overflow-hidden'
    document.body.appendChild(container)

    const colors = ['#fbbf24', '#f59e0b', '#3b82f6', '#60a5fa', '#22c55e', '#ef4444']

    for (let i = 0; i < ANIMATION.CONFETTI_COUNT; i++) {
      const confetti = document.createElement('div')
      confetti.className = 'confetti-piece absolute w-[0.5cqw] h-[1cqw] rounded-sm'
      confetti.style.left = `${Math.random() * 100}%`
      confetti.style.top = '-10px'
      confetti.style.backgroundColor = colors[Math.floor(Math.random() * colors.length)]!
      confetti.style.animation = `confetti-fall ${2 + Math.random() * 3}s linear forwards`
      confetti.style.animationDelay = `${Math.random() * 2}s`
      confetti.style.transform = `rotate(${Math.random() * 360}deg)`
      container.appendChild(confetti)
    }

    // Auto cleanup
    setTimeout(() => {
      container.parentNode?.removeChild(container)
    }, ANIMATION.CONFETTI_DURATION)
  }

  return { startConfetti }
}
