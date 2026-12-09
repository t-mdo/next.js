import { nextTestSetup } from 'e2e-utils'
import { retry } from 'next-test-utils'

// Tests that Turbopack fails a loader task whose worker thread exits, instead
// of waiting for the worker forever.
// Next.js falls back to child processes for `workerThreads` on affected
// Node.js versions, and a child process exiting is handled separately.
// @force-gate turbopack
// @force-gate turbopackWorkerThreads
describe('turbopack worker thread exit', () => {
  const { next } = nextTestSetup({
    files: __dirname,
  })

  it('fails a task whose worker thread exits, then recovers', async () => {
    // Without the fix, this request never finishes.
    const res = await next.fetch('/exit', {
      signal: AbortSignal.timeout(30_000),
    })
    expect(res.status).toBe(500)
    expect(next.cliOutput).toContain(
      'Node.js worker thread exited while evaluating'
    )

    // The next loader task runs on a healthy worker.
    await next.patchFile('exit.probe', 'recovered')
    await retry(async () => {
      expect((await next.render$('/exit'))('p').text()).toBe('recovered')
    }, 30_000)
  })
})
