import type { ReactNode } from 'react'
import { Phone, Stage } from '../../kit'
import './look.css'

// One question, three answers. ?view=a|b|c is the phone, a-web|b-web|c-web the computer.
// Replace the content and look.css with the product's own words, tokens and icons.

type Item = { title: string; value: string }
const ITEMS: Item[] = [
  { title: 'Weekly report', value: 'Every Monday at 09:00' },
  { title: 'New sign-ins', value: 'Email and phone' },
  { title: 'Failed payments', value: 'Phone, right away' },
  { title: 'Product news', value: 'Off' },
]
const Head = () => <><h1>Notifications</h1><p>Choose what reaches you, and how.</p></>
const List = () => <div className="list">{ITEMS.map((x) => <div key={x.title}><b>{x.title}</b><small>{x.value}</small></div>)}</div>
const Tiles = () => <div className="tiles">{ITEMS.map((x) => <div key={x.title}><b>{x.title}</b><small>{x.value}</small></div>)}</div>
const Sentences = () => <div className="prose">{ITEMS.map((x) => <p key={x.title}>{x.title}: <u>{x.value.toLowerCase()}</u>.</p>)}</div>

const BODY: Record<string, ReactNode> = { a: <List />, b: <Tiles />, c: <Sentences /> }
const WEB = { width: 460, height: 340 }
// Phone and computer on one board: 540 cuts the phone's empty foot and keeps both readable. Phone alone: 720.
const PHONE = { width: 340, height: 540 }
const idle = async (act: { wait: (ms: number) => Promise<void> }) => { await act.wait(12000) }

export default function Variants() {
  const [key, web] = (new URLSearchParams(window.location.search).get('view') ?? 'a').split('-')
  const body = <div className="app"><Head />{BODY[key] ?? BODY.a}</div>
  return web
    ? <Stage {...WEB} className="vr" fidelity="realistic" initial={{}} script={idle}>{() => <div className="web">{body}</div>}</Stage>
    : <Stage {...PHONE} className="vr" fidelity="realistic" initial={{}} script={idle}>{() => <Phone width={PHONE.width} frame="pro" time="9:41">{body}</Phone>}</Stage>
}
