const baseStyles = `
  body { margin: 0; padding: 0; background: #0a0a0f; font-family: 'Courier New', Courier, monospace; }
  .wrapper { background: #0a0a0f; padding: 40px 20px; }
  .container { max-width: 480px; margin: 0 auto; }
  .logo { margin-bottom: 32px; }
  .logo-icon {
    display: inline-block;
    background: #7c6af7;
    border-radius: 8px;
    width: 32px; height: 32px;
    text-align: center; line-height: 32px;
    font-size: 16px; margin-right: 10px;
    vertical-align: middle;
  }
  .logo-text {
    color: #6b6b8a; font-size: 11px;
    letter-spacing: 0.1em; text-transform: uppercase;
    vertical-align: middle;
  }
  .card {
    background: #111118;
    border: 1px solid #1e1e2e;
    border-radius: 12px;
    padding: 28px;
    position: relative;
  }
  .card-top-line {
    height: 1px;
    background: linear-gradient(90deg, transparent, #3d3580, transparent);
    margin: -28px -28px 28px -28px;
    border-radius: 12px 12px 0 0;
  }
  .title {
    color: #e8e8f0;
    font-size: 22px;
    line-height: 1.3;
    margin: 0 0 8px 0;
    font-family: Georgia, serif;
    font-style: italic;
  }
  .title span { color: #7c6af7; }
  .body-text {
    color: #6b6b8a; font-size: 13px;
    line-height: 1.7; margin: 0 0 20px 0;
  }
  .repo-chip {
    display: inline-block;
    background: #0a0a0f;
    border: 1px solid #2e2e4e;
    border-radius: 6px;
    padding: 4px 10px;
    color: #e8e8f0;
    font-size: 12px;
    text-decoration: none;
    margin-bottom: 20px;
  }
  .tag-badge {
    display: inline-block;
    background: rgba(124,106,247,0.15);
    border: 1px solid rgba(124,106,247,0.3);
    border-radius: 6px;
    padding: 4px 10px;
    color: #7c6af7;
    font-size: 13px;
    font-weight: 500;
    margin-bottom: 20px;
  }
  .btn {
    display: inline-block;
    background: #7c6af7;
    color: #ffffff !important;
    text-decoration: none;
    border-radius: 8px;
    padding: 10px 20px;
    font-size: 13px;
    font-family: 'Courier New', Courier, monospace;
    letter-spacing: 0.05em;
    margin-bottom: 16px;
  }
  .btn-ghost {
    display: inline-block;
    color: #6b6b8a !important;
    text-decoration: none;
    font-size: 11px;
    letter-spacing: 0.05em;
    border-bottom: 1px solid #2e2e4e;
    padding-bottom: 1px;
  }
  .divider {
    height: 1px;
    background: #1e1e2e;
    margin: 20px 0;
  }
  .repo-list { list-style: none; margin: 0 0 20px 0; padding: 0; }
  .repo-list li {
    padding: 8px 0;
    border-bottom: 1px solid #1e1e2e;
    font-size: 13px;
  }
  .repo-list li:last-child { border-bottom: none; }
  .repo-list a { color: #e8e8f0; text-decoration: none; }
  .repo-list a:hover { color: #7c6af7; }
  .footer {
    margin-top: 24px;
    text-align: center;
    color: #3d3d5c;
    font-size: 11px;
    letter-spacing: 0.05em;
  }
`;

export function emailWrapper(content: string): string {
  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <style>${baseStyles}</style>
</head>
<body>
  <div class="wrapper">
    <div class="container">
      <div class="logo">
        <span class="logo-icon">⚡</span>
        <span class="logo-text">Release Notifier</span>
      </div>
      <div class="card">
        <div class="card-top-line"></div>
        ${content}
      </div>
      <div class="footer">release-notifier &mdash; you're receiving this because you subscribed.</div>
    </div>
  </div>
</body>
</html>`;
}
