import { createRequire } from 'node:module'
import { bind } from './adapter.js'

export type { Definition, Event, Machine, Outcome, Rule } from './adapter.js'

const { Machine } = createRequire(import.meta.url)('./machine.cjs')
export const createMachine = bind(Machine)
