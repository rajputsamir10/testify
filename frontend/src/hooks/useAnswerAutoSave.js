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

function useAnswerAutoSave(attemptId, onError) {
  const [answers, setAnswers] = useState({})
  const timersRef = useRef({})
  const storageKey = useMemo(() => `attempt_${attemptId}_answers`, [attemptId])
  // Keep a ref in sync so flushAll is always stable (doesn't depend on answers state)
  const answersRef = useRef({})
  useEffect(() => { answersRef.current = answers }, [answers])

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
      try {
        sessionStorage.setItem(storageKey, JSON.stringify(fromServer))
      } catch {
        // Ignore storage errors (quota/private mode)
      }
      return data
    } catch {
      const local = sessionStorage.getItem(storageKey)
      if (local) {
        try {
          const parsed = JSON.parse(local)
          setAnswers(parsed)
        } catch {
          sessionStorage.removeItem(storageKey)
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
      try {
        sessionStorage.setItem(storageKey, JSON.stringify(nextState))
      } catch {
        // Ignore storage errors (quota/private mode)
      }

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
        } catch (error) {
          // We don't toast on every failure to avoid spamming the student, 
          // but we keep the local state for a retry on next change.
          console.error(`Auto-save failed for answer ${answerId}`)
          if (typeof onError === 'function') {
            const message = error?.response?.data?.detail || error?.message || 'Auto-save failed'
            onError(message)
          }
        }
      }, 1000)

      return nextState
    })
  }, [storageKey, onError])

  const flushAll = useCallback(async () => {
    // Read from ref — stable regardless of how many times answers state updates
    const entries = Object.entries(answersRef.current)
    if (entries.length === 0) {
      return
    }

    await Promise.all(entries.map(async ([answerId, entry]) => {
      if (!entry) {
        return
      }

      const hasSelection = entry.selected_option !== null && entry.selected_option !== undefined
      const hasText = Boolean(String(entry.text_answer || '').trim())
      const hasCode = Boolean(String(entry.code_answer || '').trim())

      if (!hasSelection && !hasText && !hasCode) {
        return
      }

      const savePayload = {
        selected_option: entry.selected_option,
        text_answer: entry.text_answer,
        code_answer: entry.code_answer,
      }
      await studentAPI.updateAnswer(answerId, savePayload)
    }))
  }, []) // stable — reads via ref, no state deps needed

  return {
    answers,
    hydrate,
    updateAnswer,
    flushAll,
  }
}

export default useAnswerAutoSave
