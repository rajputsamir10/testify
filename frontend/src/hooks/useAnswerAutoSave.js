import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { toast } from 'react-toastify'
import { studentAPI } from '../api/studentAPI'
import { getStarterTemplate } from '../utils/codeTemplates'

function toStateFromServer(answerList) {
  const state = {}
  answerList.forEach((answer) => {
    const isCodingQuestion = answer.question_type === 'coding' || answer.question_type === 'dsa'
    const codeAnswer = answer.code_answer || (isCodingQuestion
      ? getStarterTemplate(answer.coding_language, answer.question_type)
      : '')

    state[answer.id] = {
      selected_option: answer.selected_option || null,
      text_answer: answer.text_answer || '',
      code_answer: codeAnswer,
      execution_result: answer.execution_result || {},
    }
  })
  return state
}

function useAnswerAutoSave(attemptId) {
  const [answers, setAnswers] = useState({})
  const timersRef = useRef({})
  const storageKey = useMemo(() => `attempt_${attemptId}_answers`, [attemptId])

  useEffect(() => {
    return () => {
      Object.values(timersRef.current).forEach((timerId) => window.clearTimeout(timerId))
      timersRef.current = {}
    }
  }, [])

  const hydrate = useCallback(async () => {
    if (!attemptId) {
      return []
    }

    try {
      const { data } = await studentAPI.getAttemptAnswers(attemptId)
      const fromServer = toStateFromServer(data)
      setAnswers(fromServer)
      localStorage.setItem(storageKey, JSON.stringify(fromServer))
      return data
    } catch {
      const local = localStorage.getItem(storageKey)
      if (local) {
        try {
          const parsed = JSON.parse(local)
          setAnswers(parsed)
        } catch {
          localStorage.removeItem(storageKey)
        }
      }
      return []
    }
  }, [attemptId, storageKey])

  const updateAnswer = useCallback((answerId, payload) => {
    setAnswers((prev) => {
      const currentEntry = prev[answerId] || {
        selected_option: null,
        text_answer: '',
        code_answer: '',
        execution_result: {},
      }

      // Merge the new changes with existing state for this specific answer
      const mergedEntry = {
        ...currentEntry,
        ...payload,
      }

      const nextState = {
        ...prev,
        [answerId]: mergedEntry,
      }

      // Local storage backup
      localStorage.setItem(storageKey, JSON.stringify(nextState))

      // Debounced server save
      if (timersRef.current[answerId]) {
        window.clearTimeout(timersRef.current[answerId])
      }

      timersRef.current[answerId] = window.setTimeout(async () => {
        try {
          // Send ONLY the necessary fields to the backend
          const savePayload = {
            selected_option: mergedEntry.selected_option,
            text_answer: mergedEntry.text_answer,
            code_answer: mergedEntry.code_answer,
          }
          await studentAPI.updateAnswer(answerId, savePayload)
        } catch {
          // We don't toast on every failure to avoid spamming the student, 
          // but we keep the local state for a retry on next change.
          console.error(`Auto-save failed for answer ${answerId}`)
        }
      }, 1000)

      return nextState
    })
  }, [storageKey])

  return {
    answers,
    hydrate,
    updateAnswer,
  }
}

export default useAnswerAutoSave
