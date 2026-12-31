/** Shared helpers for `#experiencia` section tests. */
import { expect, type Locator, type Page } from '@playwright/test';

/** Matches the senior data engineer role title across PT, EN, DE. */
export const SENIOR_ROLE_PATTERN = /Engenheiro de dados sênior|Senior Data Engineer/i;

/** The details button of the role whose article text matches `rolePattern`. */
export function roleDetailsButton(page: Page, rolePattern: RegExp): Locator {
  return page
    .locator('#experiencia [data-testid="role"]')
    .filter({ hasText: rolePattern })
    .getByRole('button', { name: /^(Show details|Hide details|Ver detalhes|Ocultar detalhes|Details (anzeigen|ausblenden))$/ })
    .first();
}

/**
 * Expand the Senior Santander role collapsible regardless of viewport.
 * Returns the visible content area Locator for further assertions.
 */
export async function expandSeniorRole(
  page: Page,
  seniorPattern: RegExp = SENIOR_ROLE_PATTERN,
): Promise<Locator> {
  const section = page.locator('#experiencia');
  await section.scrollIntoViewIfNeeded();

  const seniorTrigger = roleDetailsButton(page, seniorPattern);
  await expect(seniorTrigger).toBeVisible();

  // Open the collapsible if it's not already open. CollapsibleTrigger exposes
  // aria-expanded on itself, so we read it directly.
  const expanded = await seniorTrigger.getAttribute('aria-expanded');
  if (expanded !== 'true') {
    await seniorTrigger.click();
  }

  // Radix CollapsibleTrigger sets aria-controls to the content area's id;
  // use that linkage instead of searching for a [data-radix-*] attribute
  // (Radix Collapsible 1.x emits only data-state on the content, not a
  // type-specific data-* attribute).
  const contentId = await seniorTrigger.getAttribute('aria-controls');
  if (!contentId) {
    throw new Error(`Senior role trigger missing aria-controls; cannot locate content area`);
  }
  // ID contains characters (colons) invalid in CSS selectors; use the
  // attribute selector form which accepts any value literally.
  const contentArea = page.locator(`[id="${contentId}"]`);
  await expect(contentArea).toBeVisible();
  return contentArea;
}
