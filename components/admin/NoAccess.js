// Shown in place of a dashboard page the signed-in editor is not allowed to open.
export default function NoAccess({ what = 'this page' }) {
  return (
    <div className="pa-page">
      <div className="pa-head"><div><h1>No access</h1><p>Your account does not have access to {what}.</p></div></div>
      <div className="pa-card"><div className="pa-empty"><b>Ask the site owner</b>Leads hold clients' contact details, so they are only shown to the people the owner has chosen. Everything else in the dashboard is open to you.</div></div>
    </div>
  );
}
