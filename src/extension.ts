import { execute, initialize } from './index.js';
import { readLcedaContext } from './lceda.js';

interface ExternalApiRegistrar {
  register(
    namespace: string,
    apiName: string,
    callFn: (...args: any[]) => any | Promise<any>,
    help?: unknown,
  ): void;
}

interface EdaWithExternalApi {
  sys_ExternalApi?: ExternalApiRegistrar;
}

export interface RegistrationResult {
  namespace: string;
  registered: string[];
}

/// Registers the plugin's read-only entry points on the editor's `external`
/// namespace so CLI `doc external` and bridge clients can discover/call them.
export function registerLaminateApi(eda: unknown): RegistrationResult {
  if (typeof eda !== 'object' || eda === null) {
    throw new Error('LCEDA eda object is unavailable');
  }
  const registrar = (eda as EdaWithExternalApi).sys_ExternalApi;
  if (typeof registrar?.register !== 'function') {
    throw new Error('eda.sys_ExternalApi.register is unavailable');
  }

  const namespace = 'laminate';
  const apis: Array<[string, (...args: any[]) => unknown]> = [
    ['initialize', () => initialize()],
    ['execute', (command: string, params?: Record<string, unknown>) => execute(command, params)],
    ['readContext', () => readLcedaContext(eda)],
  ];

  for (const [name, callFn] of apis) {
    registrar.register(namespace, name, callFn, {
      description: `Laminate ${name} bridge entry point`,
    });
  }

  return { namespace, registered: apis.map(([name]) => name) };
}
