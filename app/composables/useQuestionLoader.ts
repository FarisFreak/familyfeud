import { ref } from 'vue'
import { useFileDialog } from '@vueuse/core'
import { validateQuestions } from '~/utils/validators'
import type { Question } from '~/types'

export function useQuestionLoader(onLoad?: (questions: Question[]) => void) {
  const fileName = ref<string>('')
  const isLoading = ref(false)
  const error = ref<string | null>(null)

  const { files, open, reset, onChange } = useFileDialog({
    accept: '.json,application/json',
    multiple: false,
    reset: true
  })

  const loadFromFile = async (fileList: FileList | null): Promise<boolean> => {
    const file = fileList?.[0]
    if (!file) return false

    isLoading.value = true
    error.value = null

    try {
      const content = await file.text()
      const parsed: Question[] = JSON.parse(content)

      const validation = validateQuestions(parsed)
      if (!validation.valid) {
        throw new Error(validation.error)
      }

      fileName.value = file.name
      onLoad?.(parsed)

      return true
    } catch (err: any) {
      error.value = err.message || 'Format file tidak valid'
      console.error('Load question error:', err)
      return false
    } finally {
      isLoading.value = false
      reset()
    }
  }

  onChange(loadFromFile)

  return {
    fileName,
    isLoading,
    error,
    open,
    loadFromFile,
  }
}
