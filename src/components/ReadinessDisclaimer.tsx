// Shown wherever the readiness score appears in full.
export function ReadinessDisclaimer() {
  return (
    <p className="rounded-2xl border-2 border-amber-200 bg-amber-50 p-4 text-sm text-amber-950">
      <strong>This score is a guide only.</strong> OMG works it out from the records in this app and your own checklist answers.
      It is not an Ofsted grade, it is not produced or endorsed by Ofsted, and it does not guarantee any inspection outcome.
      Inspectors judge the quality of your care, teaching and safeguarding by watching your practice and talking with you,
      the children and their parents.
    </p>
  );
}
