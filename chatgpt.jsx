# Next.js ChatGPT-like Template (Vercel AI)

This single-file template contains a ready-to-use Next.js App Router project structure you can copy into a new repo. It uses Tailwind for styling and provides a client UI plus a server API route that proxies requests to Vercel's AI API using an API key stored in an environment variable.

> IMPORTANT: For Hobby/Free Vercel accounts that don't have Gateways, this template calls Vercel's AI HTTP endpoint directly. Set `VERCEL_AI_API_KEY` in your environment (or in Vercel project env) before deploying.

---

## Files (copy these into your Next.js project)

--- `package.json` ---
```json
{
  "name": "nextjs-chatgpt-template",
  "version": "1.0.0",
  "private": true,
  "scripts": {
    "dev": "next dev",
    "build": "next build",
    "start": "next start"
  },
  "dependencies": {
    "next": "^14.0.0",
    "react": "^18.2.0",
    "react-dom": "^18.2.0",
    "clsx": "^1.2.1"
  },
  "devDependencies": {
    "autoprefixer": "^10.4.0",
    "postcss": "^8.4.0",
    "tailwindcss": "^3.4.0"
  }
}
```

--- `next.config.js` ---
```js
/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
}
module.exports = nextConfig
```

--- `tailwind.config.js` ---
```js
module.exports = {
  content: ["./app/**/*.{js,ts,jsx,tsx}", "./components/**/*.{js,ts,jsx,tsx}"],
  theme: { extend: {} },
  plugins: [],
}
```

--- `postcss.config.js` ---
```js
module.exports = {
  plugins: {
    tailwindcss: {},
    autoprefixer: {},
  },
}
```

--- `app/globals.css` ---
```css
@tailwind base;
@tailwind components;
@tailwind utilities;

html,body,#root{height:100%;}
body{background:#0b1020;color:#e6eef8}
```

--- `app/layout.jsx` ---
```jsx
import './globals.css'

export const metadata = { title: 'Chat - GPT (Vercel AI)', description: 'Chat UI using Vercel AI' }

export default function RootLayout({ children }){
  return (
    <html lang="en">
      <body className="antialiased">
        {children}
      </body>
    </html>
  )
}
```

--- `app/page.jsx` (main client UI) ---
```jsx
'use client'
import { useState, useRef, useEffect } from 'react'
import clsx from 'clsx'

function Message({m}){
  return (
    <div className={clsx('max-w-3xl mx-auto my-2 p-3 rounded-lg', m.role === 'user' ? 'bg-slate-800 text-white self-end' : 'bg-slate-900 text-gray-100')}>
      <div className="whitespace-pre-wrap">{m.content}</div>
    </div>
  )
}

export default function Page(){
  const [messages, setMessages] = useState([
    { role: 'assistant', content: 'Xin chào — tôi là Chat UI mẫu. Hỏi mình điều gì nhé.' }
  ])
  const [text, setText] = useState('')
  const [loading, setLoading] = useState(false)
  const endRef = useRef(null)

  useEffect(()=>{ endRef.current?.scrollIntoView({behavior:'smooth'}) }, [messages])

  async function send(){
    if(!text.trim()) return
    const userMsg = { role: 'user', content: text }
    const newMessages = [...messages, userMsg]
    setMessages(newMessages)
    setText('')
    setLoading(true)

    try{
      const res = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type':'application/json' },
        body: JSON.stringify({ messages: newMessages })
      })

      if(!res.ok){
        const txt = await res.text()
        throw new Error(txt || 'API error')
      }

      const data = await res.json()
      // expected: { message: { role:'assistant', content: '...' } }
      const assistant = data.message || { role:'assistant', content: 'No response' }
      setMessages(prev=>[...prev, assistant])
    }catch(err){
      setMessages(prev=>[...prev, { role:'assistant', content: 'Error: '+err.message }])
    }finally{
      setLoading(false)
    }
  }

  async function onKey(e){
    if(e.key === 'Enter' && (e.ctrlKey || e.metaKey)){
      await send()
    }
  }

  return (
    <main className="min-h-screen p-6 flex flex-col">
      <header className="max-w-3xl mx-auto mb-4">
        <h1 className="text-2xl font-semibold">ChatGPT-like (Vercel AI)</h1>
        <p className="text-sm text-gray-300">Uses your Vercel AI API key on the server. Ctrl/Cmd+Enter to send.</p>
      </header>

      <section className="flex-1 overflow-auto">
        <div className="flex flex-col gap-2 max-w-3xl mx-auto">
          {messages.map((m,i)=>(<Message key={i} m={m}/>))}
          <div ref={endRef} />
        </div>
      </section>

      <footer className="max-w-3xl mx-auto mt-4">
        <div className="flex gap-2">
          <textarea
            value={text}
            onChange={e=>setText(e.target.value)}
            onKeyDown={onKey}
            rows={3}
            placeholder="Nhập nội dung... (Ctrl/Cmd+Enter để gửi)"
            className="flex-1 resize-none rounded-md bg-slate-800 p-3 text-white"
          />
          <button onClick={send} disabled={loading} className="px-4 py-2 rounded-md bg-indigo-600 hover:bg-indigo-500">
            {loading ? 'Đang...' : 'Gửi'}
          </button>
        </div>
      </footer>
    </main>
  )
}
```

--- `app/api/chat/route.js` (server API proxy)
```js
import { NextResponse } from 'next/server'

export async function POST(req){
  const body = await req.json()
  const messages = body.messages || []

  const API_KEY = process.env.VERCEL_AI_API_KEY
  if(!API_KEY){
    return NextResponse.json({ error: 'VERCEL_AI_API_KEY not set' }, { status: 500 })
  }

  // build request to Vercel AI HTTP endpoint
  const payload = {
    model: 'openai/gpt-4.1-mini',
    messages: messages.map(m=>({ role: m.role, content: m.content })),
    max_tokens: 1024
  }

  const resp = await fetch('https://api.vercel.com/v1/ai/chat/completions', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${API_KEY}`
    },
    body: JSON.stringify(payload)
  })

  if(!resp.ok){
    const txt = await resp.text()
    return NextResponse.json({ error: txt }, { status: resp.status })
  }

  const data = await resp.json()

  // Normalize response to a single assistant message
  const choice = data.choices && data.choices[0]
  const message = choice?.message || { role: 'assistant', content: JSON.stringify(data) }

  return NextResponse.json({ message })
}
```

--- `.env.local` (local only) ---
```
VERCEL_AI_API_KEY=vercel_your_key_here
NEXT_PUBLIC_APP_TITLE=ChatGPT-Vercel
```

--- README / Quick steps ---

1. Create a new Next.js project or copy the files above into a new repo.
2. Install deps: `npm install`.
3. Add your Vercel AI API key to `.env.local` (or set `VERCEL_AI_API_KEY` in Vercel project envs).
4. Run locally: `npm run dev` and open http://localhost:3000.
5. Deploy to Vercel (remember to set the env variable in the project settings).

--- Notes & optional improvements ---
- Streaming responses: this template uses simple request/response. To implement streaming you can use fetch with `response.body` and stream tokens to the client.
- Add authentication: protect your API route or add a simple middleware to prevent others from using your API key.
- Add message history persistence: use a database or localStorage.
- Add file/image input: Vercel AI supports file inputs — extend `app/api/chat/route.js` to pass `files`.

--- End of template ---
