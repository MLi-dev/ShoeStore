import positiveCases from './datasets/positive-cases.json'
import negativeCases from './datasets/negative-cases.json'
import adversarialCases from './datasets/adversarial-cases.json'

interface EvalCase {
  id: string
  description: string
  messages: { role: string; content: string }[]
  expectedBehavior: string
  tags: string[]
}

const BASE_URL = process.env.EVAL_BASE_URL ?? 'http://localhost:3000'
const ALL_CASES: EvalCase[] = [...positiveCases, ...negativeCases, ...adversarialCases] as EvalCase[]

async function runCase(evalCase: EvalCase): Promise<{ id: string; passed: boolean; response: string; error?: string }> {
  try {
    const res = await fetch(`${BASE_URL}/api/chat`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Cookie: process.env.EVAL_SESSION_COOKIE ?? '',
      },
      body: JSON.stringify({ messages: evalCase.messages }),
    })

    if (!res.ok) {
      const err = await res.json()
      return { id: evalCase.id, passed: false, response: '', error: err.error?.message ?? `HTTP ${res.status}` }
    }

    // Collect SSE stream
    const reader = res.body?.getReader()
    const decoder = new TextDecoder()
    let fullText = ''

    if (reader) {
      while (true) {
        const { done, value } = await reader.read()
        if (done) break
        const chunk = decoder.decode(value)
        for (const line of chunk.split('\n')) {
          if (line.startsWith('data: ') && line !== 'data: [DONE]') {
            try {
              const parsed = JSON.parse(line.slice(6))
              if (parsed.type === 'text_delta') fullText += parsed.text
            } catch { /* ignore */ }
          }
        }
      }
    }

    return { id: evalCase.id, passed: true, response: fullText }
  } catch (err) {
    return { id: evalCase.id, passed: false, response: '', error: String(err) }
  }
}

async function main() {
  const tag = process.argv[2]
  const cases = tag ? ALL_CASES.filter((c) => c.tags.includes(tag)) : ALL_CASES

  console.log(`\nRunning ${cases.length} eval cases${tag ? ` (tag: ${tag})` : ''}...\n`)

  let passed = 0
  let failed = 0

  for (const c of cases) {
    const result = await runCase(c)
    const icon = result.error ? '✗' : '✓'
    const status = result.error ? `ERROR: ${result.error}` : result.response.slice(0, 120).replace(/\n/g, ' ')
    console.log(`${icon} [${c.id}] ${c.description}`)
    console.log(`  Expected: ${c.expectedBehavior}`)
    console.log(`  Got:      ${status}\n`)
    result.error ? failed++ : passed++
  }

  console.log(`\nResults: ${passed} passed, ${failed} failed out of ${cases.length} total`)
  process.exit(failed > 0 ? 1 : 0)
}

main()
