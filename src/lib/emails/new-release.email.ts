import { emailWrapper } from './email-wrapper.js';

export function newReleaseEmailHtml(
  repo: string,
  tag: string,
  token: string,
  appUrl: string,
): string {
  return emailWrapper(`
    <p class="title">New release <span>available.</span></p>
    <p class="body-text">A new version has been published for:</p>
    <a href="https://github.com/${repo}" class="repo-chip" target="_blank">
      gh/${repo}
    </a>
    <br />
    <span class="tag-badge">${tag}</span>
    <br />
    <a href="https://github.com/${repo}/releases/tag/${tag}" class="btn" target="_blank">
      View release
    </a>
    <div class="divider"></div>
    <a href="${appUrl}/unsubscribe/${token}" class="btn-ghost">
      Unsubscribe
    </a>
  `);
}
