import { expect, it } from 'vitest'
import { FACES } from './Dado'

it('o d20 tem todas as faces de 1 a 20, sem repetir', () => {
  expect(FACES.map((f) => f.n).sort((a, b) => a - b)).toEqual(Array.from({ length: 20 }, (_, i) => i + 1))
})
