export const PROTOCOL_VERSION = '0.1.0';

export interface Capabilities {
  features: string[];
  supportsWrite: boolean;
}

export async function initialize(): Promise<Capabilities> {
  return { features: ['health', 'project_info'], supportsWrite: false };
}

export async function execute(
  command: string,
  _params: Record<string, unknown>,
): Promise<unknown> {
  throw new Error(`Laminate RPC is not connected yet: ${command}`);
}
