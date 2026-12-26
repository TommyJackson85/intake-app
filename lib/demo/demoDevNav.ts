/**
 * Whether to surface the Dev · AI payload nav link in the public demo shell.
 * The page at `/demo/dev/ai-payloads` remains deep-linkable for engineers;
 * generation itself stays gated server-side (`isDevAiMatterSummaryRouteEnabled`).
 */
export function shouldShowDemoDevAiNav(): boolean {
  return process.env.NODE_ENV === 'development'
}

/**
 * System contract map is a developer reference, not part of the demo walkthrough.
 * Show it only in local development when the public flag is set.
 */
export function shouldShowDemoContractMap(): boolean {
  return process.env.NODE_ENV === 'development' && process.env.NEXT_PUBLIC_DEMO_SHOW_CONTRACT_MAP === '1'
}
