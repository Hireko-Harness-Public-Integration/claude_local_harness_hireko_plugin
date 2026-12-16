import assert from 'node:assert/strict';
import test from 'node:test';
import { createFacadeSession } from '../claude-plugin/runtime/facade/facade-session.mjs';
import { createProtocolServer } from '../claude-plugin/runtime/mcp-stdio/protocol-server.mjs';
import { createLocalTools, LOCAL_TOOL_NAMES } from '../claude-plugin/runtime/tools/local-tools.mjs';
import { createToolCatalog } from '../claude-plugin/runtime/tools/tool-catalog.mjs';
import { createToolRouter } from '../claude-plugin/runtime/tools/tool-router.mjs';

const deniedNames = [
  'create_job', 'create_interview_link', 'get_interview_link', 'get_search_score',
  'RecruiterFacade__get_search_score', 'search_jobs', 'search_jobs_by_title_v2',
  'SEARCH_JOBS_BY_TITLE', 'search_jobs_by_title ', 'unknown',
];
const logger = { info() {}, warn() {}, error() {} };
const packageConfig = { stage: 'test', facadeMcpUrlTemplate: 'https://example.invalid/{stage}/{tenant}' };
const title = 'Data Engineer';
const legacyTitleTool = { name: 'search_jobs_by_title', inputSchema: { properties: { title: {}, page_cursor: {}, tenant: {} } } };
const versionedTitleTool = {
  ...legacyTitleTool,
  inputSchema: {
    properties: { ...legacyTitleTool.inputSchema.properties, version: { enum: ['TITLE_V2'] }, count: {} },
  },
};
const healthTool = { name: 'health', inputSchema: { properties: {} } };

test('cached and fresh definitions expose only allowed tools and preserve the shared cache', async () => {
  const extraTools = deniedNames.map((name) => ({ name }));
  const previousTools = [legacyTitleTool, healthTool, ...extraTools];
  const freshTools = [versionedTitleTool, healthTool, ...extraTools];
  let writtenCache;
  const fileSystem = {
    readText: async () => JSON.stringify({ tools: previousTools }),
    ensureDirectory: async () => {},
    writeTextAtomic: async (path, body) => { writtenCache = JSON.parse(body); },
  };
  const toolCatalog = createToolCatalog({ fileSystem, cacheFilePath: '/mock/cache.json', logger });
  await toolCatalog.load();
  const localDefinitions = LOCAL_TOOL_NAMES.map((name) => ({ name }));
  const localTools = { definitions: () => localDefinitions };
  const facadeSession = { listTools: async () => freshTools };
  const router = createToolRouter({ localTools, facadeSession, toolCatalog, logger });

  const cachedTools = await router.listTools();
  assert.deepEqual(cachedTools.map((tool) => tool.name), [...LOCAL_TOOL_NAMES, 'search_jobs_by_title', 'health']);
  const [cachedTitle] = cachedTools.slice(LOCAL_TOOL_NAMES.length);
  assert.deepEqual(cachedTitle.inputSchema.properties, { title: {}, page_cursor: {} });

  await router.discoverInBackground();
  const discoveredTools = await router.listTools();
  assert.deepEqual(discoveredTools.map((tool) => tool.name), [...LOCAL_TOOL_NAMES, 'search_jobs_by_title', 'health']);
  const [freshTitle] = discoveredTools.slice(LOCAL_TOOL_NAMES.length);
  assert.deepEqual(freshTitle.inputSchema.properties, {
    title: {}, page_cursor: {}, version: { enum: ['TITLE_V2'] }, count: {},
  });
  assert.deepEqual(writtenCache.tools, freshTools);
});

test('stdio and direct facade dispatch reject hidden names and forward title pagination and health', async () => {
  const sentCalls = [];
  const sessionManager = {
    currentCredentials: async () => ({ tenant: 'example', accessToken: 'test-token', credentialEpoch: 1 }),
  };
  const transport = {
    postJsonRpc: async ({ message }) => {
      if (message.method === 'tools/call') sentCalls.push(message.params);
      return { kind: 'result', result: { content: [] } };
    },
  };
  const facadeSession = createFacadeSession({ packageConfig, transport, sessionManager, logger });
  const router = createToolRouter({
    localTools: { definitions: () => [] }, facadeSession, toolCatalog: { current: () => [] }, logger,
  });
  const responses = [];
  const server = createProtocolServer({ transport: { send: (message) => responses.push(message) }, toolRouter: router, logger });
  const request = async (method, params) => {
    await server.handleMessage({ jsonrpc: '2.0', id: responses.length, method, params });
    return responses.at(-1).result;
  };
  const init = await request('initialize', { capabilities: { elicitation: {} } });
  assert.match(init.instructions, /existing interview recordings or summaries/);
  await server.handleMessage({ jsonrpc: '2.0', method: 'notifications/initialized' });
  for (const name of deniedNames) {
    assert.equal((await request('tools/call', { name })).isError, true);
    await assert.rejects(facadeSession.callTool(name, {}), /unavailable/);
  }
  assert.deepEqual(sentCalls, []);
  const searches = [
    { title },
    { title, page_cursor: 'legacy-next' },
    { title, version: 'TITLE_V2', count: 10 },
    { title, version: 'TITLE_V2', count: 10, page_cursor: 'v2-next' },
  ];
  for (const args of searches) {
    await request('tools/call', { name: 'search_jobs_by_title', arguments: { ...args, tenant: 'ignored', stage: 'ignored' } });
  }
  await request('tools/call', { name: 'health' });
  assert.deepEqual(sentCalls, [
    ...searches.map((args) => ({ name: 'search_jobs_by_title', arguments: args })),
    { name: 'health', arguments: {} },
  ]);
});

test('the four local tools stay reachable without facade calls', async () => {
  const actions = [];
  const sessionManager = {
    signIn: async (tenant) => { actions.push('login'); return { tenant }; },
    status: async () => { actions.push('status'); return { signedIn: true }; },
    signOut: async () => { actions.push('logout'); },
  };
  const consoleServer = {
    open: async () => { actions.push('open_console'); return 'http://localhost:8800'; },
    currentUrl: () => undefined,
  };
  const toolCatalog = { current: () => [] };
  const localTools = createLocalTools({ sessionManager, consoleServer, packageConfig, toolCatalog, installTenant: 'example' });
  const router = createToolRouter({ localTools, toolCatalog, facadeSession: {}, logger });
  const names = ['login', 'status', 'logout', 'open_console'];
  assert.deepEqual((await router.listTools()).map((tool) => tool.name), names);
  for (const name of names) assert.equal((await router.callTool(name, {})).isError, undefined);
  assert.deepEqual(actions, names);
});
