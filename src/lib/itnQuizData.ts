import type { Manifest, TopicPayload } from '../types/itnQuiz'

export async function loadManifest(): Promise<Manifest> {
  const res = await fetch('/data/itn/manifest.json')
  if (!res.ok) throw new Error(`Манифест не загрузился (${res.status})`)
  return res.json()
}

export async function loadTopicByPath(path: string): Promise<TopicPayload> {
  const res = await fetch(path)
  if (!res.ok) throw new Error(`Тема не загрузилась (${res.status})`)
  return res.json()
}
