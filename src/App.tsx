import { Link, Navigate, Route, Routes, useNavigate, useParams } from 'react-router-dom'
import { useEffect, useMemo, useState } from 'react'
import { loadManifest, loadTopicByPath } from './lib/itnQuizData'
import type { ManifestTopic, TopicPayload } from './types/itnQuiz'

function useManifest() {
  const [topics, setTopics] = useState<ManifestTopic[] | null>(null)
  const [err, setErr] = useState<string | null>(null)
  useEffect(() => {
    loadManifest()
      .then((m) => setTopics(m.topics))
      .catch((e: unknown) => setErr(e instanceof Error ? e.message : String(e)))
  }, [])
  return { topics, err }
}

function TopicListScreen() {
  const { topics, err } = useManifest()
  if (err)
    return (
      <main className="quiz-main">
        <p className="quiz-error">{err}</p>
      </main>
    )
  if (!topics)
    return (
      <main className="quiz-main">
        <p className="quiz-muted">Загрузка тем…</p>
      </main>
    )
  return (
    <main className="quiz-main">
      <h1 className="quiz-title">ITN — выбор темы</h1>
      <p className="quiz-lead">
        Для каждой темы — около пятидесяти вопросов с одним верным ответом. Данные в{' '}
        <code>/public/data/itn/</code>.
      </p>
      <ul className="topic-grid">
        {topics.map((t) => (
          <li key={t.topicId}>
            <Link className="topic-card" to={`/quiz/${t.topicId}`}>
              <span className="topic-card-title">{t.titleRu}</span>
              <span className="topic-card-meta">
                {t.questionCount} вопросов · модули {t.sourceModules.join(', ')}
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </main>
  )
}

function QuizScreen() {
  const { topicId } = useParams<{ topicId: string }>()
  const nav = useNavigate()
  const { topics, err: manifestErr } = useManifest()

  const [topic, setTopic] = useState<TopicPayload | null>(null)
  const [topicErr, setTopicErr] = useState<string | null>(null)

  const entry = useMemo(
    () => topics?.find((t) => t.topicId === topicId) ?? null,
    [topics, topicId],
  )

  useEffect(() => {
    if (!entry) return
    setTopic(null)
    setTopicErr(null)
    loadTopicByPath(entry.dataPath)
      .then(setTopic)
      .catch((e: unknown) => setTopicErr(e instanceof Error ? e.message : String(e)))
  }, [entry])

  const [idx, setIdx] = useState(0)
  const [chosen, setChosen] = useState<Record<string, number>>({})
  const [phase, setPhase] = useState<'run' | 'done'>('run')

  useEffect(() => {
    setIdx(0)
    setChosen({})
    setPhase('run')
  }, [topicId, topic])

  if (manifestErr)
    return (
      <main className="quiz-main">
        <p className="quiz-error">{manifestErr}</p>
      </main>
    )
  if (!topics)
    return (
      <main className="quiz-main">
        <p className="quiz-muted">Загрузка…</p>
      </main>
    )
  if (!entry) return <Navigate to="/" replace />
  if (topicErr)
    return (
      <main className="quiz-main">
        <button type="button" className="quiz-btn-secondary" onClick={() => nav('/')}>
          На главную
        </button>
        <p className="quiz-error">{topicErr}</p>
      </main>
    )
  if (!topic)
    return (
      <main className="quiz-main">
        <p className="quiz-muted">Загрузка вопросов…</p>
      </main>
    )

  const q = topic.questions[idx]
  const total = topic.questions.length
  const selected = chosen[q.id]

  function finishQuiz() {
    setPhase('done')
  }

  const score =
    phase === 'done'
      ? topic.questions.reduce((acc, qn) => {
          const pick = chosen[qn.id]
          return acc + (pick !== undefined && pick === qn.correctIndex ? 1 : 0)
        }, 0)
      : 0

  const wrong =
    phase === 'done'
      ? topic.questions.filter((qn) => {
          const pick = chosen[qn.id]
          return pick === undefined || pick !== qn.correctIndex
        })
      : []

  return (
    <main className="quiz-main quiz-main-flow">
      <header className="quiz-header-row">
        <button type="button" className="quiz-btn-secondary" onClick={() => nav('/')}>
          ← Темы
        </button>
        <span className="quiz-breadcrumb">{topic.titleRu}</span>
      </header>

      {phase === 'run' && (
        <>
          <div className="quiz-progress-wrap">
            <div className="quiz-progress-bar" role="progressbar">
              <div style={{ width: `${((idx + 1) / total) * 100}%` }} />
            </div>
            <p className="quiz-progress-text">
              Вопрос {idx + 1} из {total}
            </p>
          </div>
          <article className="quiz-question">
            <h2>{q.stem}</h2>
            <ul className="quiz-options">
              {q.options.map((opt, i) => {
                const answered = selected !== undefined
                const isPicked = selected === i
                const isCorrect = i === q.correctIndex
                let cls = 'quiz-option'
                if (answered) {
                  if (isCorrect) cls += ' quiz-option-correct'
                  else if (isPicked) cls += ' quiz-option-wrong'
                  else cls += ' quiz-option-dim'
                } else if (isPicked) {
                  cls += ' quiz-option-checked'
                }
                return (
                  <li key={i}>
                    <label className={cls}>
                      <input
                        type="radio"
                        name="opt"
                        checked={isPicked}
                        disabled={answered}
                        onChange={() =>
                          setChosen((c) => (c[q.id] !== undefined ? c : { ...c, [q.id]: i }))
                        }
                      />
                      <span>{opt}</span>
                      {answered && isCorrect ? (
                        <span className="quiz-option-badge quiz-option-badge-ok">верно</span>
                      ) : null}
                      {answered && !isCorrect && isPicked ? (
                        <span className="quiz-option-badge quiz-option-badge-bad">ваш ответ</span>
                      ) : null}
                    </label>
                  </li>
                )
              })}
            </ul>
            {selected !== undefined ? (
              <p
                className={
                  selected === q.correctIndex ? 'quiz-feedback-ok' : 'quiz-feedback-bad'
                }
              >
                {selected === q.correctIndex
                  ? 'Правильно!'
                  : `Неверно. Правильный ответ: ${q.options[q.correctIndex]}`}
                {q.rationaleRu ? <span className="quiz-rationale"> {q.rationaleRu}</span> : null}
              </p>
            ) : null}
          </article>
          <div className="quiz-actions">
            <button
              type="button"
              className="quiz-btn-secondary"
              disabled={idx <= 0}
              onClick={() => setIdx((i) => Math.max(0, i - 1))}
            >
              Назад
            </button>
            {idx + 1 < total ? (
              <button type="button" className="quiz-btn-primary" onClick={() => setIdx((i) => i + 1)}>
                Далее
              </button>
            ) : (
              <button type="button" className="quiz-btn-primary" onClick={finishQuiz}>
                Завершить
              </button>
            )}
          </div>
        </>
      )}

      {phase === 'done' && (
        <>
          <section className="quiz-results">
            <h2 className="quiz-results-title">Результат</h2>
            <p className="quiz-score">
              Верных ответов: <strong>{score}</strong> из {total} (
              {total ? Math.round((score / total) * 100) : 0}%)
            </p>
            <p className="quiz-muted">Ошибок: {wrong.length}</p>
          </section>
          {wrong.length > 0 && (
            <section className="quiz-review">
              <h3>Вопросы с ошибкой или без ответа</h3>
              <ul className="quiz-review-list">
                {wrong.map((wq) => {
                  const picked = chosen[wq.id]
                  return (
                    <li key={wq.id} className="quiz-review-item">
                      <p className="quiz-review-q">{wq.stem}</p>
                      <p className="quiz-muted">
                        Ваш ответ:{' '}
                        {picked !== undefined ? wq.options[picked] : 'нет ответа'} · верно:{' '}
                        <strong>{wq.options[wq.correctIndex]}</strong>
                      </p>
                      {wq.rationaleRu ? <p className="quiz-rationale">{wq.rationaleRu}</p> : null}
                    </li>
                  )
                })}
              </ul>
            </section>
          )}
          <div className="quiz-actions">
            <button type="button" className="quiz-btn-secondary" onClick={() => nav('/')}>
              К списку тем
            </button>
            <button
              type="button"
              className="quiz-btn-primary"
              onClick={() => {
                setIdx(0)
                setChosen({})
                setPhase('run')
              }}
            >
              Пройти снова
            </button>
          </div>
        </>
      )}
    </main>
  )
}

export default function App() {
  return (
    <div className="app-shell">
      <Routes>
        <Route path="/" element={<TopicListScreen />} />
        <Route path="/quiz/:topicId" element={<QuizScreen />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </div>
  )
}
