<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8" />
<meta name="viewport" content="width=device-width, initial-scale=1.0" />
<title>Payment Successful</title>
<style>
  * { margin: 0; padding: 0; box-sizing: border-box; }
  html, body {
    height: 100%;
    font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
    background: #0f0f1a;
    color: #fff;
    display: flex;
    align-items: center;
    justify-content: center;
    text-align: center;
    user-select: none; /* deters casual text selection/copy - not real security */
  }
  .card { padding: 32px; max-width: 420px; }
  .spinner {
    width: 56px; height: 56px;
    border: 4px solid rgba(255,255,255,0.15);
    border-top-color: #4ade80;
    border-radius: 50%;
    margin: 0 auto 24px;
    animation: spin 0.9s linear infinite;
  }
  @keyframes spin { to { transform: rotate(360deg); } }
  h1 { font-size: 20px; margin-bottom: 8px; }
  p { color: #aaa; font-size: 14px; line-height: 1.5; }
  .error { color: #f87171; }
  .btn {
    display: none;
    margin-top: 20px;
    padding: 12px 24px;
    background: #4ade80;
    color: #0f0f1a;
    border: none;
    border-radius: 8px;
    font-weight: 600;
    text-decoration: none;
    font-size: 14px;
  }
</style>
</head>
<body oncontextmenu="return false;">

<div class="card">
  <div class="spinner" id="spinner"></div>
  <h1 id="statusTitle">Verifying your payment…</h1>
  <p id="statusText">Please wait, do not close this tab.</p>
  <button class="btn" id="openBtn">Open Telegram</button>
</div>

<script>
  // ---- Mild deterrents (NOT real security - a determined user can bypass all of this) ----
  document.addEventListener('contextmenu', e => e.preventDefault());
  document.addEventListener('keydown', e => {
    const blocked =
      e.key === 'F12' ||
      (e.ctrlKey && e.shiftKey && ['I', 'J', 'C'].includes(e.key.toUpperCase())) ||
      (e.ctrlKey && e.key.toUpperCase() === 'U');
    if (blocked) e.preventDefault();
  });

  // ---- Core flow ----
  const spinner = document.getElementById('spinner');
  const title = document.getElementById('statusTitle');
  const text = document.getElementById('statusText');
  const openBtn = document.getElementById('openBtn');

  function showError(msg) {
    spinner.style.display = 'none';
    title.textContent = 'Payment could not be verified';
    title.classList.add('error');
    text.textContent = msg || 'Please contact support with your order ID.';
  }

  async function run() {
    const params = new URLSearchParams(window.location.search);
    // Cashfree appends this on the return_url you configure in the order
    const orderId = params.get('order_id');

    if (!orderId) {
      showError('Missing order reference.');
      return;
    }

    try {
      const resp = await fetch(`/api/verify-payment?order_id=${encodeURIComponent(orderId)}`);
      const data = await resp.json();

      if (!resp.ok || !data.inviteLink) {
        showError(data.error || 'Payment verification failed.');
        return;
      }

      title.textContent = 'Payment verified!';
      text.textContent = 'Opening Telegram…';

      // Convert the https://t.me/+xxxx link into a tg:// deep link
      // so the OS hands off straight to the Telegram app.
      const inviteLink = data.inviteLink; // e.g. https://t.me/+AbCdEfGhIjK
      const hash = inviteLink.split('/+')[1] || inviteLink.split('joinchat/')[1];
      const deepLink = `tg://join?invite=${hash}`;

      // Try the app deep link first
      window.location.href = deepLink;

      // Fallback button in case the app doesn't intercept it
      // (e.g. desktop without Telegram installed, or deep link blocked)
      setTimeout(() => {
        spinner.style.display = 'none';
        text.textContent = "If Telegram didn't open automatically, tap below.";
        openBtn.style.display = 'inline-block';
        // Fallback goes to the https link (still single-use, still short-lived)
        openBtn.onclick = () => { window.location.href = inviteLink; };
      }, 2500);

    } catch (err) {
      showError('Network error. Please refresh and try again.');
    }
  }

  run();
</script>

</body>
</html>
