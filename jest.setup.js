// Matchers extra: toBeInTheDocument, toBeDisabled, toHaveAttribute…
import '@testing-library/jest-dom'
import { MotionGlobalConfig } from 'framer-motion'

// Las animaciones terminan al instante en las pruebas (más rápidas y estables)
if (MotionGlobalConfig) MotionGlobalConfig.skipAnimations = true

beforeEach(() => {
  localStorage.clear()
})
