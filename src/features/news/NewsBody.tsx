import { Fragment } from 'react'
import styles from './News.module.css'
import { parseBody, parseInline } from './logic'

/** Texte d'une actu : composants React uniquement, jamais de HTML saisi. */
export function NewsBody({ body }: { body: string }) {
  return (
    <div className={styles.body}>
      {parseBody(body).map((b, i) =>
        b.type === 'ul' ? (
          <ul key={i}>
            {b.items.map((item, k) => (
              <li key={k}>
                <Inline text={item} />
              </li>
            ))}
          </ul>
        ) : (
          <p key={i}>
            {b.text.split('\n').map((line, k) => (
              <Fragment key={k}>
                {k > 0 && <br />}
                <Inline text={line} />
              </Fragment>
            ))}
          </p>
        ),
      )}
    </div>
  )
}

function Inline({ text }: { text: string }) {
  return parseInline(text).map((p, i) =>
    p.kind === 'bold' ? (
      <strong key={i}>{p.text}</strong>
    ) : p.kind === 'link' ? (
      <a key={i} href={p.text} target="_blank" rel="noreferrer">
        {p.text.replace(/^https?:\/\//, '')}
      </a>
    ) : (
      <Fragment key={i}>{p.text}</Fragment>
    ),
  )
}
