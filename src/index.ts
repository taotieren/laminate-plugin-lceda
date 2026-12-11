import {
  Capabilities,
  CommandEnvelope,
  CommandResult,
  ProtocolError,
  createEnvelope,
  toRuntimeCapabilities,
} from './protocol.js';

export {
  COMMANDS,
  PROTOCOL_VERSION,
  ProtocolError,
  createEnvelope,
  toRuntimeCapabilities,
  validateEnvelope,
} from './protocol.js';
export type { Capabilities, CommandEnvelope, CommandName, CommandResult } from './protocol.js';
export { readLcedaContext } from './lceda.js';
export type { LcedaContext } from './lceda.js';
export { registerLaminateApi } from './extension.js';
export type { RegistrationResult } from './extension.js';

export interface Transport {
  call(envelope: CommandEnvelope): Promise<CommandResult>;
}

let transport: Transport | null = null;
let sequence = 0;

export function connect(nextTransport: Transport): void {
  transport = nextTransport;
}

export function disconnect(): void {
  transport = null;
}

export async function initialize(): Promise<Record<string, unknown>> {
  const capabilities: Capabilities = {
    features: ['health', 'project_info'],
    supports_write: false,
  };
  return toRuntimeCapabilities(capabilities);
}

export async function execute(
  command: string,
  params: Record<string, unknown> = {},
): Promise<unknown> {
  sequence += 1;
  const envelope = createEnvelope(command, params, `lceda-${sequence}`);
  if (transport === null) {
    throw new ProtocolError(-32000, 'Laminate RPC is not connected');
  }
  const result = await transport.call(envelope);
  if (typeof result !== 'object' || result === null || !('data' in result)) {
    throw new ProtocolError(-32603, 'invalid command result');
  }
  return (result as CommandResult).data;
}
