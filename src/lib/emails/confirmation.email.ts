import { emailWrapper } from './email-wrapper.js';

export function confirmationEmailHtml(repo: string, token: string, appUrl: string): string {
  return emailWrapper(`
    <p class="title">Confirm your <span>subscription.</span></p>
    <p class="body-text">You requested to follow releases for:</p>
    <a href="https://github.com/${repo}" class="repo-chip" target="_blank">
      gh/${repo}
    </a>
    <br />
    <a href="${appUrl}/confirm/${token}" class="btn">
      Confirm subscription
    </a>
    <div class="divider"></div>
    <p class="body-text" style="margin: 0 0 8px 0; font-size: 11px;">
      Didn't request this?
    </p>
    <a href="${appUrl}/unsubscribe/${token}" class="btn-ghost">
      Unsubscribe
    </a>
  `);
}
