import { createRequire } from 'node:module'
import { bind } from './adapter.js'

// Local comparison only. Load the binary built for this exact host.
const { Machine } = createRequire(import.meta.url)(`./${process.platform}-${process.arch}.node`)
export const createMachine = bind(Machine)
