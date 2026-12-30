import { expect, it } from 'vitest'
import { maisNova } from './versao'

it.each([['1.3.0', '1.2.9', true], ['1.10.0', '1.9.0', true], ['2.0.0', '1.9.9', true], ['1.3.0', '1.3.0', false], ['1.2.0', '1.3.0', false]])('%s é mais nova que %s: %s', (a, b, certo) => {
  expect(maisNova(a, b)).toBe(certo)
})
