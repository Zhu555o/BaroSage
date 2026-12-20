export interface McpTextContent {
  type: 'text'
  text: string
}

export interface McpToolResponse {
  [key: string]: unknown
  content: McpTextContent[]
  isError?: boolean
}

export function textResponse(text: string): McpToolResponse {
  return {
    content: [{ type: 'text' as const, text }],
  }
}

export function errorResponse(text: string): McpToolResponse {
  return {
    isError: true,
    content: [{ type: 'text' as const, text }],
  }
}
