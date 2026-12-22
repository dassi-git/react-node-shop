// A small in-memory stand-in for the shop's API.
// Tests run the real pages, store and RTK Query endpoints; only `fetch` is replaced.
//
//   const api = installFakeApi({ 'GET /product': () => products, 'PUT /basket/:id': ({ params }) => reply(400, { message: 'x' }) })
//   api.calls            -> every request: { method, path, params, query, body }
//   api.lastCall('PUT /basket/:id')

export const reply = (status, body) => ({ __reply: true, status, body })

const compile = (key) => {
    const [method, pattern] = key.split(' ')
    const names = []
    const source = pattern.replace(/:[^/]+/g, (m) => { names.push(m.slice(1)); return '([^/]+)' })
    return { key, method, regex: new RegExp(`^${source}/?$`), names }
}

export const installFakeApi = (routes = {}) => {
    const table = Object.entries(routes).map(([key, handler]) => ({ ...compile(key), handler }))
    const calls = []

    const match = (method, path) => {
        for (const route of table) {
            if (route.method !== method) continue
            const m = path.match(route.regex)
            if (m) return { route, params: Object.fromEntries(route.names.map((n, i) => [n, decodeURIComponent(m[i + 1])])) }
        }
        return null
    }

    global.fetch = jest.fn(async (input, init) => {
        const request = input instanceof Request ? input : new Request(input, init)
        const url = new URL(request.url)
        const path = url.pathname.replace(/^\/api(?=\/)/, '')
        const method = request.method.toUpperCase()
        const text = await request.text()
        let body
        try { body = text ? JSON.parse(text) : undefined } catch { body = text }

        const found = match(method, path)
        const call = { method, path, params: found?.params || {}, query: Object.fromEntries(url.searchParams), body, route: found?.route.key }
        calls.push(call)

        let result = found
            ? (typeof found.route.handler === 'function' ? await found.route.handler(call) : found.route.handler)
            : reply(404, { message: `No fake route for ${method} ${path}` })
        if (!result || !result.__reply) result = reply(200, result ?? {})

        return new Response(JSON.stringify(result.body ?? {}), {
            status: result.status,
            headers: { 'Content-Type': 'application/json' }
        })
    })

    return {
        calls,
        callsTo: (key) => calls.filter((c) => c.route === key),
        lastCall: (key) => calls.filter((c) => c.route === key).at(-1)
    }
}
