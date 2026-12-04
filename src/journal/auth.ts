import { randomBytes } from 'node:crypto';
import type { IncomingMessage, ServerResponse } from 'node:http';
import * as oidc from 'openid-client';
import { logInfo, logWarn } from '../utils/logger.js';

const LOGIN_TTL = 10 * 60;
const SESSION_TTL = 12 * 60 * 60;
const COOKIE = '__Secure-journal_session';
const FLOW_COOKIE = '__Secure-journal_login';
const ISSUER = new URL('https://oauth.telegram.org');

type Key = { expires: number };
type Login = Key & { verifier: string };

export interface JournalAuth {
  session: (request: IncomingMessage) => string | undefined;
  start: (request: IncomingMessage, response: ServerResponse) => Promise<void>;
  callback: (request: IncomingMessage, response: ServerResponse, url: URL) => Promise<void>;
  logout: (request: IncomingMessage, response: ServerResponse) => void;
}

function readCookie(request: IncomingMessage, name: string): string {
  const part = request.headers.cookie?.split(';').map(value => value.trim()).find(value => value.startsWith(name + '='));
  return part?.slice(name.length + 1) ?? '';
}

function prune<T extends Key>(items: Map<string, T>, cap: number) {
  const now = Date.now();
  for (const [key, value] of items) {
    if (value.expires <= now) items.delete(key);
  }
  while (items.size >= cap) {
    const oldest = items.keys().next().value;
    if (oldest === undefined) break;
    items.delete(oldest);
  }
}

function redirect(response: ServerResponse, location: string, cookies?: string[]) {
  response.writeHead(303, { Location: location, ...(cookies ? { 'Set-Cookie': cookies } : {}) });
  response.end();
}

export function createPendingTelegramAuth(url: URL): JournalAuth {
  return {
    session: () => undefined,
    async start(_request, response) { redirect(response, url.pathname + '?login=setup'); },
    async callback(_request, response) { redirect(response, url.pathname + '?login=setup'); },
    logout(_request, response) { redirect(response, url.pathname); },
  };
}

export function createTelegramAuth(url: URL, clientId: string, clientSecret: string, ownerId: string): JournalAuth {
  const sessions = new Map<string, Key>();
  const pending = new Map<string, Login>();
  const callbackUrl = new URL('auth/callback', url);
  const cookie = (name: string, value: string, ttl: number) =>
    `${name}=${value}; Path=${url.pathname}; Max-Age=${ttl}; Secure; HttpOnly; SameSite=Lax`;

  const credentials = Buffer.from(`${clientId}:${clientSecret}`).toString('base64');
  // Telegram's token exchange expects the raw credentials and the client ID in the form body.
  const telegramClientAuth: oidc.ClientAuth = (_issuer, _client, body, headers) => {
    body.set('client_id', clientId);
    headers.set('authorization', `Basic ${credentials}`);
  };
  let configuration: Promise<oidc.Configuration> | undefined;
  function getConfiguration() {
    configuration ??= oidc.discovery(
      ISSUER,
      clientId,
      clientSecret,
      telegramClientAuth,
      { execute: [oidc.enableNonRepudiationChecks] },
    ).catch(error => {
      configuration = undefined;
      throw error;
    });
    return configuration;
  }

  return {
    session(request) {
      const sessionId = readCookie(request, COOKIE);
      const session = sessions.get(sessionId);
      if (session && session.expires > Date.now()) return sessionId;
      sessions.delete(sessionId);
      return undefined;
    },

    async start(request, response) {
      pending.delete(readCookie(request, FLOW_COOKIE));
      prune(pending, 64);
      const state = oidc.randomState();
      const verifier = oidc.randomPKCECodeVerifier();
      const authorizationUrl = oidc.buildAuthorizationUrl(await getConfiguration(), {
        redirect_uri: callbackUrl.href,
        scope: 'openid profile',
        response_type: 'code',
        code_challenge_method: 'S256',
        code_challenge: await oidc.calculatePKCECodeChallenge(verifier),
        state,
      });
      pending.set(state, { verifier, expires: Date.now() + LOGIN_TTL * 1000 });
      redirect(response, authorizationUrl.href, [cookie(FLOW_COOKIE, state, LOGIN_TTL)]);
    },

    async callback(request, response, incomingUrl) {
      const state = readCookie(request, FLOW_COOKIE);
      const login = pending.get(state);
      pending.delete(state);
      const clearFlow = cookie(FLOW_COOKIE, '', 0);
      if (!login || login.expires <= Date.now() || incomingUrl.searchParams.get('state') !== state) {
        redirect(response, url.pathname + '?login=expired', [clearFlow]);
        return;
      }

      try {
        const currentUrl = new URL(callbackUrl.href);
        currentUrl.search = incomingUrl.search;
        const tokens = await oidc.authorizationCodeGrant(await getConfiguration(), currentUrl, {
          expectedState: state,
          pkceCodeVerifier: login.verifier,
          idTokenExpected: true,
        });
        if (String(tokens.claims()?.id) !== ownerId) {
          logWarn('journal.telegram_account_denied');
          redirect(response, url.pathname + '?login=denied', [clearFlow]);
          return;
        }
      } catch (error) {
        const code = error instanceof Error && 'code' in error ? safeCode(error.code) : undefined;
        const oauthError = error instanceof Error && 'error' in error ? safeCode(error.error) : undefined;
        logWarn('journal.telegram_login_failed', { code, oauthError });
        redirect(response, url.pathname + '?login=failed', [clearFlow]);
        return;
      }

      sessions.delete(readCookie(request, COOKIE));
      prune(sessions, 24);
      const sessionId = randomBytes(32).toString('base64url');
      sessions.set(sessionId, { expires: Date.now() + SESSION_TTL * 1000 });
      logInfo('journal.telegram_login_succeeded');
      redirect(response, url.pathname, [cookie(COOKIE, sessionId, SESSION_TTL), clearFlow]);
    },

    logout(request, response) {
      sessions.delete(readCookie(request, COOKIE));
      pending.delete(readCookie(request, FLOW_COOKIE));
      redirect(response, url.pathname, [cookie(COOKIE, '', 0), cookie(FLOW_COOKIE, '', 0)]);
    },
  };
}

function safeCode(value: unknown): string | undefined {
  return typeof value === 'string' && /^[a-z0-9_]{1,60}$/i.test(value) ? value : undefined;
}
