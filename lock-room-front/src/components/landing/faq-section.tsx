import { Link } from '@tanstack/react-router'
import { Plus } from 'lucide-react'
import { VaultArt } from './vault-art'
import { SectionIndex } from './site-elements'

const QUESTIONS = [
  {
    question: 'What if I forget my master password?',
    answer: (
      <>
        Open <Link to="/recover">account recovery</Link> and enter your email
        and recovery key. You can then set a new master password and keep your
        entries. If you downloaded the key at sign-up, look for{' '}
        <code>lock-room-recovery-key.txt</code>.
      </>
    ),
  },
  {
    question: 'What if I lose my recovery key?',
    answer: (
      <>
        If you know your master password, sign in and change it under{' '}
        <strong>Settings → Security</strong> to get a new recovery key. Save the
        new key and wait for confirmation before discarding the old one. If you
        lose both your password and your recovery key, we can’t restore access
        to your vault.
      </>
    ),
  },
  {
    question: 'Can Lock Room read my saved passwords?',
    answer: (
      <>
        Your browser encrypts titles and contents before uploading them. The
        stored data alone doesn’t reveal your passwords. We can see account
        details and entry timestamps.{' '}
        <a href="#security">Compare what your browser and our server see</a>.
      </>
    ),
  },
  {
    question: 'Can I open my vault on another device?',
    answer:
      'Yes. Sign in with the same email and master password on the other device. Your browser downloads the encrypted entries and unlocks them locally.',
  },
  {
    question: 'Where is my vault stored?',
    answer:
      'The hosted version stores encrypted entries in a PostgreSQL database on the server. If you run your own instance, the entries live in the database you configure.',
  },
  {
    question: 'Can I export my vault?',
    answer:
      'You can copy one entry at a time from the dashboard. Bulk export is currently unavailable. Your recovery key file doesn’t include your entries.',
  },
  {
    question: 'What if Lock Room goes offline?',
    answer:
      'You need the server to sign in and retrieve entries. If the hosted service shuts down permanently, a recovery key alone can’t recreate your vault. Keep a separate, secure backup of essential information.',
  },
  {
    question: 'Is Lock Room open source?',
    answer: (
      <>
        Yes. You can review the frontend and API in the{' '}
        <a href="https://github.com/konton-pro/lock-room">GitHub repository</a>.
        The README includes instructions for running your own instance.
      </>
    ),
  },
]

export function FaqSection() {
  return (
    <section
      id="faq"
      aria-labelledby="faq-heading"
      className="site-width site-section two-columns"
    >
      <div className="section-meta">
        <span>[ FAQ ]</span>
        <SectionIndex number={7} />
      </div>
      <div className="faq-intro">
        <h2 id="faq-heading">
          Before you <br />
          lock in.
        </h2>
        <VaultArt shape="question" className="faq-art" />
      </div>
      <div className="faq-list">
        {QUESTIONS.map(({ question, answer }, index) => (
          <details key={question} open={index === 0}>
            <summary>
              <span aria-hidden="true">
                {String(index + 1).padStart(2, '0')}
              </span>
              {question}
              <Plus size={20} aria-hidden="true" />
            </summary>
            <p>{answer}</p>
          </details>
        ))}
      </div>
    </section>
  )
}
