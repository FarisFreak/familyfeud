import { ref, onUnmounted } from 'vue'
import { ANIMATION } from '~/config/projector'

export function useVisualFeedback() {
  const showBigMistake = ref(false)
  const showBigCorrect = ref(false)
  const flashMistake = ref(false)
  const flashCorrect = ref(false)

  let flashTimeout: ReturnType<typeof setTimeout> | null = null

  const triggerFlash = (type: 'correct' | 'mistake', duration = ANIMATION.FLASH_DURATION) => {
    if (flashTimeout) clearTimeout(flashTimeout)

    flashCorrect.value = type === 'correct'
    flashMistake.value = type === 'mistake'

    flashTimeout = setTimeout(() => {
      flashCorrect.value = false
      flashMistake.value = false
    }, duration)
  }

  const playMistake = () => {
    showBigCorrect.value = false
    showBigMistake.value = true
    triggerFlash('mistake')
  }

  const playCorrect = () => {
    showBigMistake.value = false
    showBigCorrect.value = true
    triggerFlash('correct')
  }

  const resetIndicators = () => {
    showBigMistake.value = false
    showBigCorrect.value = false
    if (flashTimeout) clearTimeout(flashTimeout)
    flashMistake.value = false
    flashCorrect.value = false
  }

  onUnmounted(() => {
    if (flashTimeout) clearTimeout(flashTimeout)
  })

  return {
    // State
    showBigMistake,
    showBigCorrect,
    flashMistake,
    flashCorrect,
    // Actions
    playMistake,
    playCorrect,
    resetIndicators,
    triggerFlash,
  }
}
