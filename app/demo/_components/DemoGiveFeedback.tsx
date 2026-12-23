'use client'

import { useId, useState } from 'react'

async function copyText(text: string): Promise<boolean> {
  if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
    try {
      await navigator.clipboard.writeText(text)
      return true
    } catch {
      return false
    }
  }
  return false
}

/** One staff-only feedback entry for the demo workspace. */
export default function DemoGiveFeedback() {
  const baseId = useId()
  const [open, setOpen] = useState(false)
  const [comment, setComment] = useState('')
  const [notice, setNotice] = useState('Feedback stays on this device unless you copy it.')

  async function handleCopy() {
    const text = comment.trim()
    if (!text) {
      setNotice('Enter feedback before copying.')
      return
    }
    const copied = await copyText(`LawIntake demo feedback\n\n${text}`)
    setNotice(copied ? 'Feedback copied on this device.' : 'Copying was unavailable. Select the text and copy it manually.')
  }

  return (
    <section
      data-testid="demo-give-feedback"
      aria-labelledby={`${baseId}-heading`}
      style={{
        marginTop: 24,
        padding: '14px 16px',
        border: '1px solid rgba(23, 124, 128, 0.22)',
        borderRadius: 10,
        background: 'white',
      }}
    >
      <div style={{ display: 'flex', justifyContent: 'space-between', gap: 12, alignItems: 'center', flexWrap: 'wrap' }}>
        <div>
          <h2 id={`${baseId}-heading`} style={{ margin: 0, fontSize: 16, fontWeight: 800, color: '#134252' }}>
            Give feedback
          </h2>
          <p style={{ margin: '4px 0 0', fontSize: 13, color: '#627c71', lineHeight: 1.45 }}>
            One optional note about this demo. Do not include client or confidential details.
          </p>
        </div>
        <button
          type="button"
          aria-expanded={open}
          aria-controls={`${baseId}-panel`}
          onClick={() => setOpen((value) => !value)}
          style={{
            background: '#208096',
            color: 'white',
            border: 'none',
            borderRadius: 6,
            padding: '10px 14px',
            fontWeight: 800,
            fontSize: 14,
            cursor: 'pointer',
          }}
        >
          {open ? 'Hide feedback' : 'Give feedback'}
        </button>
      </div>

      {open ? (
        <div id={`${baseId}-panel`} style={{ marginTop: 12, display: 'grid', gap: 10 }}>
          <label htmlFor={`${baseId}-comment`} style={{ fontSize: 13, fontWeight: 800, color: '#134252' }}>
            Your feedback
          </label>
          <textarea
            id={`${baseId}-comment`}
            rows={4}
            maxLength={2000}
            value={comment}
            onChange={(event) => setComment(event.target.value)}
            style={{
              width: '100%',
              boxSizing: 'border-box',
              padding: '10px 12px',
              borderRadius: 8,
              border: '1px solid rgba(15, 39, 66, 0.18)',
              font: 'inherit',
              fontSize: 14,
              color: '#134252',
              resize: 'vertical',
            }}
          />
          <div style={{ display: 'flex', gap: 10, alignItems: 'center', flexWrap: 'wrap' }}>
            <button
              type="button"
              onClick={() => void handleCopy()}
              style={{
                background: '#134252',
                color: 'white',
                border: 'none',
                borderRadius: 6,
                padding: '8px 12px',
                fontWeight: 800,
                fontSize: 13,
                cursor: 'pointer',
              }}
            >
              Copy feedback
            </button>
            <p role="status" style={{ margin: 0, fontSize: 12, color: '#627c71' }}>
              {notice}
            </p>
          </div>
        </div>
      ) : null}
    </section>
  )
}
