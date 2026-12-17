import { z } from 'zod'

const customErrorMap = (issue, ctx) => {
  if (issue.code === z.ZodIssueCode.too_small) {
    if (issue.type === 'string') {
      if (issue.minimum === 1) {
        return { message: 'This field is required' }
      }
      return { message: `Must be at least ${issue.minimum} characters` }
    }
  }

  if (issue.code === z.ZodIssueCode.too_big) {
    if (issue.type === 'string') {
      return { message: `Cannot exceed ${issue.maximum} characters` }
    }
  }

  if (issue.code === z.ZodIssueCode.invalid_string) {
    if (issue.validation === 'email') {
      return { message: 'Please enter a valid email address' }
    }
  }

  return { message: ctx.defaultError }
}

z.setErrorMap(customErrorMap)

export default customErrorMap
