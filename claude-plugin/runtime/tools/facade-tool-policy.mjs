// The facade also serves other clients. Restrict only this plugin's tool surface.
const ALLOWED_FACADE_TOOLS = new Set(['health', 'search_jobs_by_title']);

export function isAllowedFacadeTool(toolName) {
  return ALLOWED_FACADE_TOOLS.has(toolName);
}

export const UNAVAILABLE_FACADE_TOOL_MESSAGE = 'This tool is unavailable in the Hireko lookup plugin.';
