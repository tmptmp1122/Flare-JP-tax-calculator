/**
 * 検証スクリプト(verify.js / verify-incremental.js)が使うテスト対象ウォレット。
 *
 * このリポジトリは公開されているので、第三者のアドレスをコードに埋め込まない。
 * 実チェーンで検証するウォレットは、環境変数 TEST_WALLET で渡す。
 *
 *   PowerShell:  $env:TEST_WALLET = '0x...'; npm run verify:all
 *   bash:        TEST_WALLET=0x... npm run verify:all
 *
 * 報酬の受取履歴があるウォレットを指定すること（履歴が無いと検証できる内容が少ない）。
 * 自分のウォレットを使う場合も、コードやコミットには書かず、環境変数だけで渡す。
 */

import { isValidAddress } from '../shared/decode.js';

export const TEST_WALLET_HELP =
  "TEST_WALLET に、報酬の受取履歴があるウォレットのアドレスを指定してください。" +
  "例) PowerShell: $env:TEST_WALLET = '0x...'; npm run verify:all  /  bash: TEST_WALLET=0x... npm run verify:all";

/**
 * @returns {{ wallet: string|null, reason?: 'unset'|'invalid' }}
 */
export function getTestWallet() {
  const raw = (process.env.TEST_WALLET || '').trim();
  if (!raw) return { wallet: null, reason: 'unset' };
  if (!isValidAddress(raw)) return { wallet: null, reason: 'invalid' };
  return { wallet: raw };
}
