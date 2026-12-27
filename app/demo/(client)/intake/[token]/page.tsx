'use client'

import { useParams } from 'next/navigation'
import { useLayoutEffect, useMemo, useState } from 'react'
import { DEMO_SEED_INTAKE_TOKENS } from '@/lib/demo/demoData'
import { DEMO_BUYER_TYPE_OPTIONS, DEMO_TRANSACTION_ROLE_OPTIONS } from '@/lib/demo/demoIntakeFlow'
import {
  validateDemoClientIntake,
  type DemoIntakeFieldErrors,
  type DemoIntakeRequiredField,
} from '@/lib/demo/demoIntakeValidation'
import type { DemoIntakeSnapshot, DemoPartyType, DemoTransactionRole } from '@/lib/demo/types'
import { useDemoStore } from '@/lib/demo/store'
import {
  createEmptyPropertyTaxIssue,
  normalizePropertyTaxIssue,
  propertyTaxIssueForIntakeSnapshot,
  propertyTaxTaxYearError,
} from '@/lib/demo/propertyTaxIssue'
import PropertyTaxIntakeSection from '@/app/demo/_components/PropertyTaxIntakeSection'
import { useAiDraft } from '@/lib/demo/ai'
import {
  applyIntakeFollowupDraft,
  buildIntakeFollowups,
  buildIntakeFollowupsPayload,
} from '@/lib/demo/intakeFollowups'
import {
  DEMO_AI_LAWYER_MUST_REVIEW,
  DEMO_INTAKE_AI_ASSISTANT_NOTICE,
  DEMO_INTAKE_EXISTING_LAWYER_NOTICE,
} from '@/lib/demo/demoAiDisclosure'

function normalizeSnapshot(s: DemoIntakeSnapshot): DemoIntakeSnapshot {
  return {
    ...s,
    transactionRole: s.transactionRole ?? 'buyer',
    transactionRoleOther: s.transactionRoleOther ?? '',
    propertyType: s.propertyType ?? 'Single-Family Home',
    propertyTaxIssue: s.propertyTaxIssue
      ? normalizePropertyTaxIssue(s.propertyTaxIssue)
      : undefined,
  }
}

type FieldDef = {
  key: Exclude<
    keyof DemoIntakeSnapshot,
    'transactionRole' | 'transactionRoleOther' | 'propertyTaxIssue' | 'transactionContext' | 'followUpAnswers'
  >
  label: string
  kind: 'text' | 'email' | 'tel' | 'date' | 'select' | 'textarea'
  options?: string[]
}

const leadFieldDefs: FieldDef[] = [
  { key: 'clientName', label: 'Client name', kind: 'text' },
  { key: 'clientEmail', label: 'Client email', kind: 'email' },
  { key: 'clientPhone', label: 'Client phone', kind: 'tel' },
]

const tailFieldDefs: FieldDef[] = [
  {
    key: 'matterType',
    label: 'Matter type',
    kind: 'select',
    options: [
      'Financed Residential Purchase',
      'Cash Residential Purchase',
      'Residential Purchase - New File',
      'Refinance',
      'Commercial Purchase',
    ],
  },
  { key: 'propertyAddress', label: 'Property address', kind: 'text' },
  {
    key: 'propertyType',
    label: 'Property type',
    kind: 'select',
    options: ['Single-Family Home', 'Condo', 'Townhouse', 'Commercial', 'Land'],
  },
  { key: 'county', label: 'County', kind: 'text' },
  { key: 'targetClosingDate', label: 'Target closing date', kind: 'date' },
  { key: 'notes', label: 'Notes', kind: 'textarea' },
]

/** Short demo URL alias used in share links → pending seeded client intake form. */
const DEMO_TOKEN_SEED_ALIAS = 'demo-token-seed'

export default function DemoClientIntakePage() {
  const params = useParams()
  const rawToken = typeof params.token === 'string' ? params.token : ''
  const token =
    rawToken === DEMO_TOKEN_SEED_ALIAS ? DEMO_SEED_INTAKE_TOKENS.pendingClient : rawToken
  const { intakeLeads, submitDemoIntakeLead } = useDemoStore()
  const lead = useMemo(() => intakeLeads.find((l) => l.token === token), [intakeLeads, token])

  const [form, setForm] = useState<DemoIntakeSnapshot | null>(null)
  const [fieldErrors, setFieldErrors] = useState<DemoIntakeFieldErrors>({})
  const [showErrors, setShowErrors] = useState(false)

  // Sync before paint so seeded tokens do not flash a stuck "Loading…" state.
  useLayoutEffect(() => {
    if (!lead) {
      setForm(null)
      return
    }
    setForm(normalizeSnapshot(lead.submittedIntake ?? lead.intake))
  }, [lead])

  const submitted = lead?.status === 'submitted'
  const deterministicFollowups = useMemo(() => (form ? buildIntakeFollowups(form) : []), [form])
  const followupsPayload = useMemo(() => (form ? buildIntakeFollowupsPayload(form) : null), [form])
  const followupDraft = useAiDraft('intakeFollowups', followupsPayload, {
    enabled: Boolean(form) && !submitted,
  })
  const followups = useMemo(
    () =>
      followupDraft.status === 'success'
        ? applyIntakeFollowupDraft(deterministicFollowups, followupDraft.data)
        : deterministicFollowups,
    [deterministicFollowups, followupDraft.data, followupDraft.status],
  )
  const followUpAnswers = form?.followUpAnswers ?? {}

  const setField = <K extends keyof DemoIntakeSnapshot>(k: K, v: DemoIntakeSnapshot[K]) => {
    if (!form) return
    const next = { ...form, [k]: v }
    setForm(next)
    if (showErrors) setFieldErrors(validateDemoClientIntake(next))
  }

  const setTransactionRole = (role: DemoTransactionRole) => {
    setForm((prev) =>
      prev
        ? {
            ...prev,
            transactionRole: role,
            transactionRoleOther: role === 'other' ? prev.transactionRoleOther : '',
          }
        : prev
    )
    if (showErrors && form) {
      setFieldErrors(
        validateDemoClientIntake({
          ...form,
          transactionRole: role,
        }),
      )
    }
  }

  const errorFor = (field: DemoIntakeRequiredField) => (showErrors ? fieldErrors[field] : undefined)

  if (!token) {
    return (
      <div data-testid="demo-intake-not-found" style={{ color: '#134252', maxWidth: 560 }}>
        <h1 style={{ fontSize: 24, marginBottom: 8 }}>Intake link not found</h1>
        <p style={{ color: '#627c71', marginBottom: 0 }}>
          This link is invalid or has expired. Ask your law firm for a new intake link.
        </p>
      </div>
    )
  }

  if (!lead) {
    return (
      <div data-testid="demo-intake-not-found" style={{ color: '#134252', maxWidth: 560 }}>
        <h1 style={{ fontSize: 24, marginBottom: 8 }}>Intake link not found</h1>
        <p style={{ color: '#627c71', marginBottom: 0 }}>
          This link is invalid or has expired. Ask your law firm for a new intake link.
        </p>
      </div>
    )
  }

  if (!form) return <p style={{ color: '#627c71' }}>Loading…</p>

  const renderFields = (defs: FieldDef[]) =>
    defs.map((f) => {
      const common = {
        width: '100%',
        padding: '10px 12px',
        borderRadius: 6,
        border: '1px solid rgba(94,82,64,0.22)',
        background: submitted ? '#f4f4f0' : 'white',
        color: '#134252',
      } as const
      const required =
        f.key === 'clientName' || f.key === 'clientEmail' || f.key === 'clientPhone' || f.key === 'propertyAddress'
      const error = required ? errorFor(f.key as DemoIntakeRequiredField) : undefined
      const invalidBorder = error ? '1px solid #b42318' : '1px solid rgba(94,82,64,0.22)'
      return (
        <div key={f.key}>
          <label htmlFor={`cf-${f.key}`} style={{ fontSize: 12, color: '#627c71', fontWeight: 800 }}>
            {f.label}
            {required ? ' *' : ''}
          </label>
          {f.kind === 'select' ? (
            <select
              id={`cf-${f.key}`}
              value={form[f.key]}
              disabled={submitted}
              onChange={(e) => setField(f.key, e.target.value)}
              style={{ ...common, marginTop: 4, cursor: submitted ? 'not-allowed' : 'pointer' }}
            >
              {(f.options ?? []).map((o) => (
                <option key={o} value={o}>
                  {o}
                </option>
              ))}
            </select>
          ) : f.kind === 'textarea' ? (
            <textarea
              id={`cf-${f.key}`}
              value={form[f.key]}
              readOnly={submitted}
              onChange={(e) => setField(f.key, e.target.value)}
              rows={3}
              style={{ ...common, marginTop: 4, resize: submitted ? 'none' : 'vertical' }}
            />
          ) : (
            <input
              id={`cf-${f.key}`}
              type={f.kind}
              value={form[f.key]}
              readOnly={submitted}
              onChange={(e) => setField(f.key, e.target.value)}
              aria-invalid={error ? true : undefined}
              aria-describedby={error ? `cf-${f.key}-error` : undefined}
              required={required || undefined}
              style={{ ...common, marginTop: 4, border: invalidBorder }}
            />
          )}
          {error && (
            <div
              id={`cf-${f.key}-error`}
              data-testid={`demo-intake-error-${f.key}`}
              role="alert"
              style={{ marginTop: 4, fontSize: 12, color: '#b42318', fontWeight: 700 }}
            >
              {error}
            </div>
          )}
        </div>
      )
    })

  return (
    <div data-testid="demo-intake-form" style={{ maxWidth: 560 }}>
      <div
        data-testid="demo-intake-copy"
        style={{
          marginBottom: 20,
          padding: '12px 14px',
          borderRadius: 8,
          border: '1px solid #f0b429',
          background: '#fff8e6',
          color: '#134252',
          fontWeight: 800,
          fontSize: 13,
        }}
      >
        Demo client intake. Submitting updates the firm&apos;s demo Intake / Leads list in this browser (localStorage). AI drafts send intake and matter fields to /api/demo-ai.
      </div>

      <div
        data-testid="demo-intake-ai-notice"
        style={{
          marginBottom: 20,
          padding: '12px 14px',
          borderRadius: 8,
          border: '1px solid rgba(94,82,64,0.2)',
          background: 'white',
          color: '#134252',
          fontSize: 13,
          lineHeight: 1.45,
        }}
      >
        <p style={{ margin: 0 }}>{DEMO_INTAKE_AI_ASSISTANT_NOTICE}</p>
        <p style={{ margin: '8px 0 0', fontWeight: 800 }}>{DEMO_AI_LAWYER_MUST_REVIEW}</p>
        <p style={{ margin: '8px 0 0', fontWeight: 800 }}>{DEMO_INTAKE_EXISTING_LAWYER_NOTICE}</p>
      </div>

      <div
        style={{
          background: 'white',
          border: '1px solid rgba(94,82,64,0.2)',
          borderRadius: 10,
          padding: 20,
        }}
      >
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 12, marginBottom: 16 }}>
          <div>
            <h1 style={{ margin: '0 0 6px', fontSize: 22, fontWeight: 900, color: '#134252' }}>Review and complete your intake</h1>
            <p style={{ margin: 0, color: '#627c71', fontSize: 14, lineHeight: 1.45 }}>
              Please review the details below and update anything that is incorrect.
            </p>
          </div>
          <span
            style={{
              padding: '4px 10px',
              borderRadius: 999,
              fontSize: 11,
              fontWeight: 900,
              border: '1px solid rgba(32,128,150,0.35)',
              color: '#208096',
              background: '#e8f5f0',
              whiteSpace: 'nowrap',
            }}
          >
            Secure form
          </span>
        </div>

        {submitted && (
          <div
            role="status"
            style={{
              marginBottom: 16,
              padding: 12,
              borderRadius: 8,
              background: '#e8f5f0',
              border: '1px solid rgba(47,133,90,0.35)',
              color: '#2f855a',
              fontWeight: 800,
              fontSize: 14,
            }}
          >
            Submitted on {lead.clientSubmittedAt ? new Date(lead.clientSubmittedAt).toLocaleString() : '—'}. You can close this page.
          </div>
        )}

        <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          {renderFields(leadFieldDefs)}

          <div>
            <div style={{ fontSize: 12, color: '#627c71', fontWeight: 800, marginBottom: 6 }}>What is your role in this transaction?</div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              {DEMO_TRANSACTION_ROLE_OPTIONS.map((o) => (
                <label
                  key={o.value}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: 8,
                    cursor: submitted ? 'not-allowed' : 'pointer',
                    fontSize: 14,
                    color: '#134252',
                  }}
                >
                  <input
                    type="radio"
                    name="client-intake-tx-role"
                    checked={form.transactionRole === o.value}
                    disabled={submitted}
                    onChange={() => setTransactionRole(o.value)}
                  />
                  {o.label}
                </label>
              ))}
            </div>
            {form.transactionRole === 'other' && (
              <div style={{ marginTop: 10 }}>
                <label htmlFor="cf-transactionRoleOther" style={{ fontSize: 12, color: '#627c71', fontWeight: 800 }}>
                  Describe (short)
                </label>
                <input
                  id="cf-transactionRoleOther"
                  type="text"
                  value={form.transactionRoleOther}
                  readOnly={submitted}
                  onChange={(e) => setField('transactionRoleOther', e.target.value)}
                  placeholder="e.g. lender rep, POA, estate"
                  aria-invalid={errorFor('transactionRoleOther') ? true : undefined}
                  aria-describedby={errorFor('transactionRoleOther') ? 'cf-transactionRoleOther-error' : undefined}
                  style={{
                    width: '100%',
                    marginTop: 4,
                    padding: '10px 12px',
                    borderRadius: 6,
                    border: errorFor('transactionRoleOther') ? '1px solid #b42318' : '1px solid rgba(94,82,64,0.22)',
                    background: submitted ? '#f4f4f0' : 'white',
                    color: '#134252',
                  }}
                />
                {errorFor('transactionRoleOther') ? (
                  <div
                    id="cf-transactionRoleOther-error"
                    data-testid="demo-intake-error-transactionRoleOther"
                    role="alert"
                    style={{ marginTop: 4, fontSize: 12, color: '#b42318', fontWeight: 700 }}
                  >
                    {errorFor('transactionRoleOther')}
                  </div>
                ) : null}
              </div>
            )}
          </div>

          {(form.transactionRole === 'buyer' || form.transactionRole === 'both') && (
            <div>
              <label htmlFor="cf-buyerType" style={{ fontSize: 12, color: '#627c71', fontWeight: 800, marginBottom: 6, display: 'block' }}>
                Buyer type *
              </label>
              <select
                id="cf-buyerType"
                value={form.buyerType ?? ''}
                disabled={submitted}
                aria-invalid={errorFor('buyerType') ? true : undefined}
                aria-describedby={errorFor('buyerType') ? 'cf-buyerType-error' : undefined}
                onChange={(e) => {
                  const v = e.target.value
                  setField('buyerType', v === '' ? undefined : (v as DemoPartyType))
                }}
                style={{
                  width: '100%',
                  marginTop: 4,
                  padding: '10px 12px',
                  borderRadius: 6,
                  border: errorFor('buyerType') ? '1px solid #b42318' : '1px solid rgba(94,82,64,0.22)',
                  background: submitted ? '#f4f4f0' : 'white',
                  color: '#134252',
                  cursor: submitted ? 'not-allowed' : 'pointer',
                }}
              >
                <option value="">Select…</option>
                {DEMO_BUYER_TYPE_OPTIONS.map((o) => (
                  <option key={o.value} value={o.value}>
                    {o.label}
                  </option>
                ))}
              </select>
              {errorFor('buyerType') && (
                <div
                  id="cf-buyerType-error"
                  data-testid="demo-intake-error-buyerType"
                  role="alert"
                  style={{ marginTop: 4, fontSize: 12, color: '#b42318', fontWeight: 700 }}
                >
                  {errorFor('buyerType')}
                </div>
              )}
            </div>
          )}

          {renderFields(tailFieldDefs)}

          <PropertyTaxIntakeSection
            idPrefix="client-intake"
            value={form.propertyTaxIssue ?? createEmptyPropertyTaxIssue()}
            propertyAddress={form.propertyAddress}
            matterCounty={form.county}
            readOnly={submitted}
            taxYearError={
              showErrors ? propertyTaxTaxYearError(form.propertyTaxIssue, form.propertyAddress) : null
            }
            onChange={(next) => setField('propertyTaxIssue', next)}
          />

          {followups.length > 0 ? (
            <div data-testid="demo-intake-followups" style={{ marginTop: 4 }}>
              <div style={{ fontSize: 12, color: '#627c71', fontWeight: 800, marginBottom: 6 }}>
                A few follow-up questions
              </div>
              <p style={{ margin: '0 0 10px', color: '#627c71', fontSize: 13, lineHeight: 1.45 }}>
                These questions change with the answers above. They are optional. {DEMO_AI_LAWYER_MUST_REVIEW}
              </p>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                {followups.map((item) => (
                  <div key={item.id} data-testid={`demo-intake-followup-${item.id}`}>
                    <label
                      htmlFor={`cf-followup-${item.id}`}
                      style={{ fontSize: 13, color: '#134252', fontWeight: 800, display: 'block' }}
                    >
                      {item.question}
                    </label>
                    <div style={{ marginTop: 2, fontSize: 12, color: '#627c71', lineHeight: 1.4 }}>{item.reason}</div>
                    <input
                      id={`cf-followup-${item.id}`}
                      type="text"
                      value={followUpAnswers[item.id] ?? ''}
                      readOnly={submitted}
                      onChange={(e) =>
                        setField('followUpAnswers', {
                          ...followUpAnswers,
                          [item.id]: e.target.value,
                        })
                      }
                      style={{
                        width: '100%',
                        marginTop: 4,
                        padding: '10px 12px',
                        borderRadius: 6,
                        border: '1px solid rgba(94,82,64,0.22)',
                        background: submitted ? '#f4f4f0' : 'white',
                        color: '#134252',
                      }}
                    />
                  </div>
                ))}
              </div>
            </div>
          ) : null}
        </div>

        {showErrors &&
        (Object.keys(fieldErrors).length > 0 ||
          propertyTaxTaxYearError(form.propertyTaxIssue, form.propertyAddress)) && (
          <div role="alert" style={{ marginTop: 12, padding: 10, borderRadius: 8, background: '#fee', color: '#842029', fontWeight: 700, fontSize: 13 }}>
            Please fix the highlighted fields before submitting.
          </div>
        )}

        <button
          type="button"
          disabled={submitted}
          onClick={() => {
            const errors = validateDemoClientIntake(form)
            const taxYearError = propertyTaxTaxYearError(form.propertyTaxIssue, form.propertyAddress)
            setFieldErrors(errors)
            setShowErrors(true)
            if (Object.keys(errors).length > 0 || taxYearError) return
            const propertyTaxIssue = propertyTaxIssueForIntakeSnapshot(
              form.propertyTaxIssue,
              form.propertyAddress,
            )
            const answers = Object.fromEntries(
              followups
                .map((item) => [item.id, (form.followUpAnswers?.[item.id] ?? '').trim()] as const)
                .filter(([, value]) => value !== ''),
            )
            submitDemoIntakeLead(token, {
              ...form,
              propertyTaxIssue,
              followUpAnswers: answers,
            })
          }}
          style={{
            width: '100%',
            marginTop: 18,
            background: submitted ? '#94a3a8' : '#208096',
            color: 'white',
            border: 'none',
            padding: '12px 14px',
            borderRadius: 8,
            fontWeight: 900,
            cursor: submitted ? 'not-allowed' : 'pointer',
          }}
        >
          {submitted ? 'Already submitted' : 'Submit Intake'}
        </button>
      </div>
    </div>
  )
}
