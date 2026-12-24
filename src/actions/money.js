import { Linking } from 'react-native';
import { getSecret } from '../config';

/**
 * Money transfer via USSD. SAFE BY DESIGN:
 *  - We never see or store your bank login or PIN.
 *  - Jarvis only builds your bank's USSD transfer code and opens the dialer.
 *  - YOU press call and enter your PIN on your SIM to approve. Nothing moves
 *    without your PIN.
 *
 * The bank template is configured once in Settings, e.g. GTBank:
 *   *737*1*{amount}*{account}#
 * (placeholders {amount} and {account} are filled in per transfer.)
 */
export async function preview(params) {
  const template = await getSecret('bankTemplate');
  if (!template) {
    return {
      ok: false,
      error: 'No bank USSD template set yet. Open Settings and add it, e.g. *737*1*{amount}*{account}#'
    };
  }
  const amount = Number(params.amount);
  const account = String(params.account || '').replace(/\D/g, '');
  if (!amount || amount <= 0) return { ok: false, error: 'I need a valid amount.' };
  if (account.length !== 10) {
    return { ok: false, error: 'I need the recipient\u2019s 10-digit account number (NUBAN).' };
  }
  const ussd = template
    .replace('{amount}', String(amount))
    .replace('{account}', account);

  return {
    ok: true,
    title: '\uD83D\uDCB0 Transfer money',
    detail:
      `Amount: \u20A6${amount.toLocaleString()}\n` +
      `To account: ${account}` +
      (params.bank ? `\nBank: ${params.bank}` : '') +
      `\n\nYou will enter your PIN on your SIM to approve.`,
    danger: true,
    payload: { ussd }
  };
}

export async function run(payload) {
  // Encode # for the tel: URI so the full USSD string reaches the dialer.
  const url = 'tel:' + payload.ussd.replace(/#/g, '%23');
  await Linking.openURL(url);
  return { ok: true };
}
