import type { DomPayload } from '@smtg/shared';

const fieldSelector = 'input[name], select[name], textarea[name]';

function text(value: string | null | undefined): string {
  return value?.replace(/\s+/g, ' ').trim() ?? '';
}

function fieldLabel(field: HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement): string {
  if (field.id) {
    const explicit = document.querySelector<HTMLLabelElement>(`label[for="${CSS.escape(field.id)}"]`);
    const label = text(explicit?.textContent);
    if (label) return label;
  }

  const wrapping = field.closest('label');
  const wrappedLabel = text(wrapping?.textContent);
  if (wrappedLabel) return wrappedLabel;

  const ariaLabel = text(field.getAttribute('aria-label'));
  if (ariaLabel) return ariaLabel;

  return field.name;
}

function fieldValue(field: HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement): string {
  if (field instanceof HTMLInputElement && (field.type === 'checkbox' || field.type === 'radio')) {
    return field.checked ? field.value || 'checked' : '';
  }

  return field.value;
}

function detectPolicyId(values: Record<string, string>): string | undefined {
  const datasetPolicyId = text(document.documentElement.dataset.policyId || document.body.dataset.policyId);
  if (datasetPolicyId) return datasetPolicyId;

  const policyDataElement = document.querySelector<HTMLElement>('[data-policy-id]');
  const policyDataValue = text(policyDataElement?.dataset.policyId);
  if (policyDataValue) return policyDataValue;

  const policyInput = document.querySelector<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>(
    '[name="policy_id"], [name="policyId"]',
  );
  const policyValue = policyInput ? text(fieldValue(policyInput)) : '';
  if (policyValue) return policyValue;

  const urlPolicyId = new URL(window.location.href).searchParams.get('policy_id');
  if (text(urlPolicyId)) return text(urlPolicyId);

  return text(values.policy_id || values.policyId || values.policy_number || values.policyNumber) || undefined;
}

function detectFormType(): string {
  const form = document.querySelector('form');
  return (
    text(form?.getAttribute('data-form-type')) ||
    text(form?.getAttribute('name')) ||
    text(form?.id) ||
    text(document.body.dataset.formType) ||
    'claim_form'
  );
}

function extractDomPayload(): DomPayload {
  const fields = Array.from(
    document.querySelectorAll<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>(fieldSelector),
  ).filter((field) => field.type !== 'hidden' && !field.disabled);

  const currentFieldValues: Record<string, string> = {};
  const formFields = fields.map((field) => {
    const value = fieldValue(field);
    currentFieldValues[field.name] = value;

    return {
      name: field.name,
      label: fieldLabel(field),
      required: field.required || field.getAttribute('aria-required') === 'true',
      value_present: text(value).length > 0,
    };
  });

  return {
    form_type: detectFormType(),
    form_fields: formFields,
    current_field_values: currentFieldValues,
    policy_id: detectPolicyId(currentFieldValues),
  };
}

export default defineContentScript({
  matches: ['https://claims.example.test/*', 'https://*.claims.example.test/*', 'http://localhost:3000/demo-claim*'],
  main() {
    document.documentElement.dataset.smtgExtension = 'ready';

    browser.runtime.onMessage.addListener((message: unknown) => {
      if (
        typeof message === 'object' &&
        message !== null &&
        'type' in message &&
        message.type === 'smtg:get-dom-payload'
      ) {
        return Promise.resolve(extractDomPayload());
      }

      return false;
    });
  },
});
