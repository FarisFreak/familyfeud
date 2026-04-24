import type { Question } from '~/types'

export const validateQuestions = (questions: unknown): { valid: boolean; error?: string } => {
  if (!Array.isArray(questions)) {
    return { valid: false, error: 'Format JSON harus berupa array' }
  }

  for (let i = 0; i < questions.length; i++) {
    const q = questions[i] as Partial<Question>

    if (!q?.id || !q?.type || !q?.question || !Array.isArray(q.answers)) {
      return { valid: false, error: `Question #${i + 1} memiliki format tidak valid` }
    }

    for (let j = 0; j < q.answers.length; j++) {
      const a = q.answers[j]
      if (!a?.id || typeof a.text !== 'string' || typeof a.points !== 'number') {
        return { valid: false, error: `Question "${q.id}" Answer #${j + 1} format tidak valid` }
      }
    }
  }

  return { valid: true }
}
