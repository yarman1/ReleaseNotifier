import { emailWrapper } from './email-wrapper.js';

export function deactivationEmailHtml(repos: string[]): string {
  return emailWrapper(`
    <p class="title">Subscriptions <span>deactivated.</span></p>
    <p class="body-text">
      The following repositories no longer exist on GitHub.<br />
      Your subscriptions have been automatically deactivated.
    </p>
    <ul class="repo-list">
      ${repos
        .map(
          (r) => `
        <li>
          <a href="https://github.com/${r}" target="_blank">${r}</a>
        </li>
      `,
        )
        .join('')}
    </ul>
    <div class="divider"></div>
    <p class="body-text" style="margin: 0; font-size: 11px;">
      No further action is needed.
    </p>
  `);
}
