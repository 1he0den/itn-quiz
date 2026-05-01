export type ManifestTopic = {
  topicId: string
  titleRu: string
  dataPath: string
  questionCount: number
  sourceModules: number[]
}

export type Manifest = {
  version: number
  topics: ManifestTopic[]
}

export type QuizQuestion = {
  id: string
  stem: string
  options: string[]
  correctIndex: number
  rationaleRu?: string
}

export type TopicPayload = {
  topicId: string
  titleRu: string
  sourceModules: number[]
  coverage: { note?: string }[]
  questionCount: number
  questions: QuizQuestion[]
}
