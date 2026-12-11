export const PROTOCOL_VERSION = '0.1.0';

export const COMMANDS = [
  'health',
  'project_info',
  'netlist_export',
  'pcb_netlist_export',
  'netlist_diff',
  'thermal_input',
  'thermal_profile',
  'cad_export',
  'verify_thermal',
] as const;

export type CommandName = (typeof COMMANDS)[number];

export interface CommandEnvelope {
  schema_version: string;
  id: string;
  command: { name: CommandName } & Record<string, unknown>;
  params: Record<string, unknown>;
  dry_run: boolean;
}

export interface CommandResult {
  data: unknown;
}

export interface Capabilities {
  features: string[];
  supports_write: boolean;
}

export class ProtocolError extends Error {
  readonly code: number;

  constructor(code: number, message: string) {
    super(message);
    this.name = 'ProtocolError';
    this.code = code;
  }
}

const UNSAFE_KEYS = new Set(['__proto__', 'constructor', 'prototype']);

function isPlainObject(value: unknown): value is Record<string, unknown> {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) {
    return false;
  }
  return Object.keys(value).every((key) => !UNSAFE_KEYS.has(key));
}

function isCommandName(value: unknown): value is CommandName {
  return typeof value === 'string' && (COMMANDS as readonly string[]).includes(value);
}

export function createEnvelope(
  command: string,
  params: Record<string, unknown>,
  id: string,
): CommandEnvelope {
  if (!isCommandName(command)) {
    throw new ProtocolError(-32602, `unknown command: ${command}`);
  }
  if (!isPlainObject(params)) {
    throw new ProtocolError(-32602, 'params must be a plain object');
  }
  return validateEnvelope({
    schema_version: PROTOCOL_VERSION,
    id,
    command: { name: command },
    params,
    dry_run: false,
  });
}

export function validateEnvelope(value: unknown): CommandEnvelope {
  if (!isPlainObject(value)) {
    throw new ProtocolError(-32600, 'envelope must be a plain object');
  }
  if (value.schema_version !== PROTOCOL_VERSION) {
    throw new ProtocolError(-32600, `unsupported schema_version: ${String(value.schema_version)}`);
  }
  if (typeof value.id !== 'string' || value.id.length === 0) {
    throw new ProtocolError(-32602, 'id must be a non-empty string');
  }
  if (!isPlainObject(value.command) || !isCommandName(value.command.name)) {
    throw new ProtocolError(-32602, 'command.name is not allowed');
  }
  if (!isPlainObject(value.params)) {
    throw new ProtocolError(-32602, 'params must be a plain object');
  }
  if (typeof value.dry_run !== 'boolean') {
    throw new ProtocolError(-32602, 'dry_run must be a boolean');
  }
  return value as unknown as CommandEnvelope;
}

export function toRuntimeCapabilities(capabilities: Capabilities): Record<string, unknown> {
  return {
    features: capabilities.features,
    supportsWrite: capabilities.supports_write,
  };
}
