export interface Rule {
  readonly from: string
  readonly event: string
  readonly to: string
  readonly guard?: { readonly field: string; readonly code: string }
}

export interface Definition {
  readonly rules_version: 'v1'
  readonly machine: string
  readonly machine_version: string
  readonly initial: string
  readonly states: readonly string[]
  readonly rules: readonly Rule[]
}

export type Event = { readonly type: string; readonly [field: string]: string | boolean }
export type Outcome =
  | { type: 'transition'; to: string }
  | { type: 'guard'; code: string }
  | { type: 'invalid_transition' }

// Inline definitions retain their event names and required boolean facts.
// JSON loaded at runtime is validated by the same Rust engine.
type Fact<F extends string> = string extends F ? Event : Record<F, boolean>
type Input<R extends Rule> = R extends Rule
  ? string extends R['event']
    ? Event
    : R extends { guard: { field: infer F extends string } }
      ? { type: R['event'] } & Fact<F>
      : { type: R['event'] }
  : never

export interface Machine<D extends Definition = Definition> {
  readonly state: D['states'][number]
  /** Check the event without changing state. */
  preview(event: Input<D['rules'][number]>): Outcome
  /** Advance only on a transition. A guard or invalid transition preserves state. */
  apply(event: Input<D['rules'][number]>): Outcome
  /** Release the underlying machine. Calling this twice is safe. */
  free(): void
}

interface Engine {
  readonly state: string
  preview(input: string): string
  apply(input: string): string
  free?(): void
}

// JSON.stringify normally drops undefined, functions and symbols. Do not silently
// remove a guard or an unexpected payload property at the binding boundary.
function encode(input: unknown): string {
  return JSON.stringify(input, (key, value: unknown) => {
    if (typeof value === 'undefined' || typeof value === 'function' || typeof value === 'symbol') {
      throw new TypeError(`Expected JSON data at ${key || 'root'}`)
    }
    return value
  })
}

export function bind(Engine: new (definition: string) => Engine) {
  return function createMachine<const D extends Definition>(definition: D): Machine<D> {
    let handle: Engine | undefined = new Engine(encode(definition))
    function current() {
      if (!handle) throw new Error('Machine has been freed')
      return handle
    }
    return {
      get state() { return current().state },
      preview(event) {
        const input = encode(event)
        return JSON.parse(current().preview(input))
      },
      apply(event) {
        const input = encode(event)
        return JSON.parse(current().apply(input))
      },
      free() {
        handle?.free?.()
        handle = undefined
      },
    }
  }
}
