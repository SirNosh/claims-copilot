import { Hono } from 'hono';

export const demoClaimRoute = new Hono();

function demoClaimHtml(): string {
  return `<!doctype html>
<html lang="en" data-policy-id="POL-DEMO-100">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    <title>SMTG Demo Claim Form</title>
    <style>
      body {
        margin: 0;
        background: #f4f5f7;
        color: #1d2430;
        font-family: Inter, system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif;
      }

      main {
        max-width: 760px;
        margin: 48px auto;
        border: 1px solid #d9dee7;
        border-radius: 8px;
        padding: 24px;
        background: #fff;
      }

      label {
        display: grid;
        gap: 6px;
        margin-top: 16px;
        font-size: 14px;
      }

      input,
      textarea {
        border: 1px solid #b9c1cf;
        border-radius: 6px;
        padding: 10px;
        font: inherit;
      }
    </style>
  </head>
  <body data-form-type="auto_claim">
    <main>
      <h1>Demo Claim Form</h1>
      <p>This local page exposes <code>data-policy-id="POL-DEMO-100"</code> for the extension MVP.</p>
      <form data-form-type="auto_claim">
        <label>
          Policy number
          <input name="policy_number" value="POL-DEMO-100" required />
        </label>
        <label>
          Loss type
          <input name="loss_type" value="Rental vehicle needed after covered collision" required />
        </label>
        <label>
          Claim notes
          <textarea name="claim_notes">The insured vehicle is unavailable while repairs are pending.</textarea>
        </label>
      </form>
    </main>
  </body>
</html>`;
}

demoClaimRoute.get('', (c) => {
  return c.html(demoClaimHtml());
});

demoClaimRoute.get('/', (c) => {
  return c.html(demoClaimHtml());
});
